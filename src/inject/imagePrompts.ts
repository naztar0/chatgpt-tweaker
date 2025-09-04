/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html } from 'uhtml';
import { sendGptApiRequest } from '@/utils/inject/requests';
import { getConfig, getSettings } from '@/utils/inject/storage';
import { makeElement } from '@/utils/inject/template';
import { waitForElement } from '@/utils/helpers';
import { FIREFOX } from '@/config';

interface TabState {
  config: Config | null;
  settings: Settings | null;
  lastChatId: string;
  conversation: Conversation | null;
  imagePrompts: ImagePrompts[];
  localArticleMappings: Record<string, Record<string, string>>; // <ChatId, <Local, Remote>>
}

const tabsState: TabState = {
  config: null,
  settings: null,
  lastChatId: '',
  conversation: null,
  imagePrompts: [],
  localArticleMappings: {},
};

interface ImagePrompts {
  id: string;
  prompts: string[];
  parentId: string;
}

const IMAGE_PROMPT_RE = /\{.*"prompt":/s;

const refreshConfig = async () => {
  const storage = await getConfig();
  tabsState.config = storage.config;
};

const refreshSettings = async () => {
  const storage = await getSettings();
  tabsState.settings = storage.settings;
};

const getConversation = async (id: string) => {
  await refreshConfig();
  const { data } = await sendGptApiRequest<Conversation>(`/conversation/${id}`, 'GET', tabsState.config?.authToken);
  return data;
};

const updateConversation = async (id?: string) => {
  const conversation = await getConversation(id || tabsState.lastChatId);
  if (conversation) {
    tabsState.conversation = conversation;
  }
};

const getCurrentChatId = () => {
  const url = new URL(window.location.href);
  const pathSplit = url.pathname.split('/');
  const c = pathSplit.findIndex((p) => p === 'c');
  if (c === -1) {
    return null;
  }
  return pathSplit[c + 1];
};

const isImagePrompt = (node: MappingNode) => (
  node?.message?.author?.role === 'assistant' && (
    node.message.content.content_type === 'text' &&
    IMAGE_PROMPT_RE.test(node.message.content.parts[0]) ||
    node.message.content.content_type === 'code' &&
    IMAGE_PROMPT_RE.test(node.message.content.text)
  )
);

const checkImageReturnPrompt = (node: MappingNode) => {
  if (
    node?.message?.author?.role === 'tool' &&
    node.message.content.content_type === 'text'
  ) {
    return tabsState.imagePrompts.findIndex((value) => value.parentId === node.parent);
  }
};

const checkImageGenTitle = (node: MappingNode) => {
  if (
    node?.message?.author?.role === 'tool' &&
    node.message.content.content_type === 'multimodal_text' &&
    !!node.message.metadata.image_gen_title
  ) {
    return tabsState.imagePrompts.findIndex((value) => value.parentId === node.parent);
  }
};

const updateImagePrompts = async () => {
  if (!tabsState.conversation?.mapping) {
    return;
  }

  for (const [nodeId, nodeData] of Object.entries(tabsState.conversation.mapping)) {
    if (isImagePrompt(nodeData)) {
      const json = (nodeData.message.content as TextContent).parts?.[0] || (nodeData.message.content as CodeContent).text;
      const request = JSON.parse(json) as ImageRequest;
      let id = nodeId;
      const parent = tabsState.conversation.mapping[nodeData.parent!];
      if (parent.message.content.content_type === 'model_editable_context') {
        id = parent.id;
        const grandParent = tabsState.conversation.mapping[parent.parent!];
        if (grandParent.message.author.role === 'system') {
          id = grandParent.id;
        }
      }
      tabsState.imagePrompts.push({ id, prompts: [request.prompt], parentId: nodeId });
      continue;
    }

    const imageReturnPrompt = checkImageReturnPrompt(nodeData);
    if (imageReturnPrompt !== undefined) {
      const value = (nodeData.message.content as TextContent).parts[0];
      tabsState.imagePrompts[imageReturnPrompt].prompts.push(value);
      tabsState.imagePrompts[imageReturnPrompt].parentId = nodeId;
      continue;
    }

    const imageGenTitle = checkImageGenTitle(nodeData);
    if (imageGenTitle !== undefined) {
      const value = nodeData.message.metadata.image_gen_title;
      tabsState.imagePrompts[imageGenTitle].prompts.push(value);
      tabsState.imagePrompts[imageGenTitle].parentId = nodeId;
    }
  }
};

const waitForGenImage = async (element: HTMLElement) => {
  // determine if it's an image; if not, the rest of the code will never continue for this article
  await waitForElement('[class*="group/imagegen-image"]', element);
  // wait until image will be generated
  await waitForElement('div[style*="filter: blur(0px)"]', element);
};

const refreshArticlesIntegrations = (nodes: NodeListOf<HTMLElement>) => {
  let needUpdate = false;
  for (const node of nodes) {
    if (node.getAttribute('tweaker-prompt')) {
      continue;
    }
    let nodeId = node.getAttribute('data-turn-id');
    if (!nodeId) {
      continue;
    }
    if (nodeId.startsWith('request-')) {
      nodeId = tabsState.localArticleMappings[tabsState.lastChatId]?.[nodeId] || null;
      if (!nodeId) {
        continue;
      }
    }
    const hasImages = !!node.querySelector('[class*="group/imagegen-image"]');
    if (!hasImages) {
      continue;
    }
    if (!tabsState.conversation?.mapping?.[nodeId]) {
      needUpdate = true;
    }
    const imagePrompt = tabsState.imagePrompts.find((value) => value.id === nodeId);
    if (!imagePrompt) {
      continue;
    }
    node.setAttribute('tweaker-prompt', 'true');
    injectImagePrompts(node, imagePrompt.prompts);
  }
  return needUpdate;
};

const updateArticles = async (articles: NodeListOf<HTMLElement>) => {
  const needUpdate = refreshArticlesIntegrations(articles);
  if (needUpdate) {
    await updateConversation();
    await updateImagePrompts();
    refreshArticlesIntegrations(articles);
  }
};

const onArticlesChanged = async (mutation: MutationRecord) => {
  const newArticle = mutation.addedNodes[0] as HTMLDivElement;

  const dataTurnId = newArticle.getAttribute('data-turn-id');
  // if it's a new local data-turn-id
  if (dataTurnId?.startsWith('request-')) {
    if (!tabsState.localArticleMappings[tabsState.lastChatId]) {
      tabsState.localArticleMappings[tabsState.lastChatId] = {};
    }
    if (dataTurnId in tabsState.localArticleMappings[tabsState.lastChatId]) {
      await updateArticles(mutation.target.childNodes as NodeListOf<HTMLElement>);
      return;
    }
    await waitForGenImage(newArticle);

    const parentArticleId = newArticle.previousElementSibling?.getAttribute('data-turn-id');
    if (!parentArticleId || parentArticleId?.startsWith('request-')) {
      return;
    }
    await updateConversation();
    await updateImagePrompts();

    if (!tabsState.conversation?.mapping) {
      return;
    }
    const remoteParent = tabsState.conversation.mapping[parentArticleId];
    for (const remoteTurnId of remoteParent.children) {
      if (!(remoteTurnId in Object.values(tabsState.localArticleMappings[tabsState.lastChatId]))) {
        tabsState.localArticleMappings[tabsState.lastChatId][dataTurnId] = remoteTurnId;
      }
    }
    refreshArticlesIntegrations(mutation.target.childNodes as NodeListOf<HTMLElement>);
  }
  // if it's an actual remote data-turn-id
  else {
    // if it doesn't have children, it might be the first assistant message with an image
    if (!newArticle.nextElementSibling?.matches('article[data-turn-id]')) {
      await waitForGenImage(newArticle);
    } else {
      // wait for at least one article to be an image, it's required after the history update
      await waitForGenImage(newArticle.parentElement!);
    }
    await updateArticles(mutation.target.childNodes as NodeListOf<HTMLElement>);
  }
};

const addArticleObserver = async (observer: MutationObserver, prevChatId = '') => {
  const parentElement = await waitForElement<HTMLDivElement>(
    `div:has(>article[data-turn]):not([tweaker-chat-id="${prevChatId}"])`,
  );
  parentElement.setAttribute('tweaker-chat-id', tabsState.lastChatId);
  observer.disconnect();
  observer.observe(parentElement, { childList: true });
  return parentElement;
};

const triggerArticleObserver = (parentElement: HTMLDivElement) => {
  parentElement.insertAdjacentElement('afterbegin', document.createElement('article'));
};

const injectImagePrompts = (article: HTMLElement, prompts: string[]) => {
  const imageButton = article.querySelector('button[disabled]');
  if (!imageButton) {
    return;
  }
  const itemsTree = createItemsTree(prompts);
  imageButton.removeAttribute('disabled');
  imageButton.addEventListener('click', () => {
    if (itemsTree.style.display === 'none') {
      itemsTree.style.removeProperty('display');
    } else {
      itemsTree.style.display = 'none';
    }
  });
  if (!tabsState.settings?.openImagePromptsByDefault) {
    itemsTree.style.display = 'none';
  }
  const container = imageButton.parentElement!.parentElement!;
  container.insertAdjacentElement('afterend', itemsTree);
};

const createItemsTree = (items: string[]) => makeElement<HTMLDivElement>(html`
  <div class="relative z-0" style="height: auto; overflow-y: hidden">
    <div class="relative flex h-full flex-col" style="gap: 12px; margin: 4px 0">
      ${items.map((item) => html`
        <div class="text-token-text-secondary neu-len start-0 end-0 top-0 flex origin-left">
          <div class="relative neu-len flex w-full items-start gap-2 overflow-clip">
            <div class="flex h-full w-4 neu-len shrink-0 flex-col items-center gap-2">
              <div class="flex h-5 shrink-0 neu-len items-center justify-center">
                <div class="bg-token-interactive-icon-tertiary-default naz-tar0 h-[6px] w-[6px] rounded-full" />
              </div>
              <div class="bg-token-border-medium naz-tar0 h-full w-[1px] rounded-full" />
            </div>
            <div class="text-token-text-secondary text-sm markdown prose w-full break-words markdown-new-styling">
              <p>${item}</p>
            </div>
          </div>
        </div>
      `)}
    </div>
  </div>
`);

const observer = new MutationObserver(async (mutations) => {
  for (const mutation of mutations) {
    if ((mutation.addedNodes?.[0] as HTMLElement)?.tagName === 'ARTICLE') {
      await onArticlesChanged(mutation);
    }
  }
});

const main = async ()  => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX)) {
    return;
  }

  const chatId = getCurrentChatId();
  if (chatId) {
    tabsState.lastChatId = chatId;
    addArticleObserver(observer).then((el) => setTimeout(triggerArticleObserver, 1e3, el));
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'historyStateUpdated') {
      const chatId = getCurrentChatId();
      if (!chatId || chatId === tabsState.lastChatId) {
        return;
      }
      const prevChatId = tabsState.lastChatId;
      tabsState.lastChatId = chatId;
      addArticleObserver(observer, prevChatId).then(triggerArticleObserver);
    }
  });
};

Promise.all([
  main(),
]).then();
