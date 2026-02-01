/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html, unsafe } from 'uhtml';
import { Loader } from '@/components/loader';
import { File } from '@/services/models';
import { Attachment } from '@/services/models';
import { FilePreview } from '@/inject/filePreview';
import { makeElement } from '@/utils/inject/template';
import { sendGptApiRequest } from '@/utils/inject/requests';
import { openImageInPIP } from '@/utils/inject/pip';
import { getConfig, getSettings } from '@/utils/inject/storage';
import { sendProxyDbRequest } from '@/utils/inject/db';
import { sendTunnelMessage } from '@/utils/inject/tunnel';
import { mimeToExt, mimeToSpecName } from '@/utils/inject/mimeTypes';
import { formatDate, formatSize, truncateMiddle } from '@/utils/helpers';
import { FIREFOX } from '@/config';
import FilesIcon from '@/assets/files.svg?raw';
import PreviewIcon from '@/assets/preview.svg?raw';
import DownloadIcon from '@/assets/download.svg?raw';
import '@/styles/filesTable.css';

interface TabState {
  config: Config | null;
  settings: Settings | null;
  attachments: Attachment[];
  displayResults: Attachment[];
  files: File[];
  fromRole: 'user' | 'assistant';
  orderBy: 'asc' | 'desc';
  sortBy: 'name' | 'date' | 'size';
  searchQuery: string;
  videoElement: HTMLVideoElement | null;
  canvasElement: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  filePreview: FilePreview | null;
}

const tabsState: TabState = {
  config: null,
  settings: null,
  attachments: [],
  displayResults: [],
  files: [],
  fromRole: 'user',
  orderBy: 'desc',
  sortBy: 'date',
  searchQuery: '',
  videoElement: null,
  canvasElement: null,
  ctx: null,
  filePreview: null,
};

const refreshConfig = async () => {
  tabsState.config = await getConfig();
};

const refreshSettings = async () => {
  tabsState.settings = await getSettings();
};

const getAttachments = async () => {
  const result = await sendProxyDbRequest('getAttachments', ['next', tabsState.fromRole]);
  return result.map((v) => new Attachment(v));
};

const getFile = async (fileId: string) => {
  const file = tabsState.files.find((file) => file.id === fileId);
  if (file) {
    return file;
  }

  let result: TFile;

  if (FIREFOX) {
    result = await sendProxyDbRequest('getFile', [fileId]);
  } else {
    result = await new Promise<TFile>((resolve) =>
      sendTunnelMessage({
        type: 'getFile',
        data: fileId,
      }, (e) => {
        if (e.data?.type === 'result') {
          resolve(e.data.data);
        }
      }),
    );
  }

  if (result) {
    const file = new File(result);
    tabsState.files.push(file);
    return file;
  }
};

const getDownloadUrl = async (attachment: Attachment) => {
  await refreshConfig();
  const params = new URLSearchParams({ inline: 'false' });
  if (attachment.chatType === 'gizmo') {
    params.set('gizmo_id', attachment.chatId);
  }
  const { data } = await sendGptApiRequest<DownloadData>(
    `/files/download/${attachment.id}?${params}`,
    'GET',
    tabsState.config?.authToken,
  );
  return data.download_url;
};

const getCompleteFileName = (name: string, mimeType: string) => {
  if (name.includes('.')) {
    return name;
  }
  const specName = mimeToSpecName[mimeType];
  if (specName) {
    return specName;
  }
  const ext = mimeToExt[mimeType];
  if (ext) {
    return `${name}.${ext}`;
  }
  return name;
};

const downloadBlob = async (blobUrl: string, filename: string, mimeType: string) => {
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = getCompleteFileName(filename, mimeType);
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

const sortData = (sortBy?: TabState['sortBy'], invertOrder: boolean = false) => {
  if (sortBy && invertOrder && sortBy === tabsState.sortBy) {
    tabsState.orderBy = tabsState.orderBy === 'desc' ? 'asc' : 'desc';
  }
  tabsState.sortBy = sortBy ?? tabsState.sortBy;
  if (tabsState.sortBy === 'name') {
    tabsState.displayResults.sort((a, b) => (
        tabsState.orderBy === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    ));
  }
  if (tabsState.sortBy === 'size') {
    tabsState.displayResults.sort((a, b) => (
      tabsState.orderBy === 'asc' ? a.size - b.size : b.size - a.size
    ));
  }
  if (tabsState.sortBy === 'date') {
    tabsState.displayResults.sort((a, b) => (
      tabsState.orderBy === 'asc' ?
        new Date(a.date).getTime() - new Date(b.date).getTime() :
        new Date(b.date).getTime() - new Date(a.date).getTime()
    ));
  }
};

const searchData = (searchQuery?: TabState['searchQuery']) => {
  tabsState.searchQuery = searchQuery !== undefined ? searchQuery.toLowerCase() : tabsState.searchQuery;
  if (!tabsState.searchQuery) {
    tabsState.displayResults = tabsState.attachments;
    return;
  }
  tabsState.displayResults = tabsState.attachments.filter((file) =>
    file.name.toLowerCase().includes(tabsState.searchQuery) ||
    file.chatTitle.toLowerCase().includes(tabsState.searchQuery));
};

const createFilesTable = (root?: HTMLDivElement) => {
  if (!root) {
    root = document.getElementById('tweaker-files-table-root') as HTMLDivElement;
    if (!root) {
      root = document.createElement('div');
      root.id = 'tweaker-files-table-root';
    }
  }
  root.innerHTML = '';

  const getColumn = (col: string) => {
    const colName = chrome.i18n.getMessage(`files_col_${col}`);
    return tabsState.sortBy === col ? `${colName} ${tabsState.orderBy === 'asc' ? '↑' : '↓'}` : colName;
  };

  const onColumnClick = (col: string) => {
    sortData(col as TabState['sortBy'], true);
    createFilesTable(root);
  };

  const openPreview = async (blobUrl: string) => {
    if (FIREFOX) {
      tabsState.filePreview?.updateImage(blobUrl);
      tabsState.filePreview?.show();
    } else {
      await openImageInPIP(blobUrl, tabsState.canvasElement!, tabsState.ctx!, tabsState.videoElement!);
    }
  };

  const onPreviewClick = async (attachment: Attachment) => {
    if (tabsState.settings?.saveFilesLocally) {
      const file = await getFile(attachment.id);
      if (file) {
        await openPreview(file.getBlobUrl());
        return;
      }
    }
    if (!attachment.cachedUrl) {
      attachment.cachedUrl = await getDownloadUrl(attachment);
    }
    await openPreview(attachment.cachedUrl);
  };

  const onDownloadClick = async (attachment: Attachment) => {
    if (tabsState.settings?.saveFilesLocally) {
      const file = await getFile(attachment.id);
      if (file) {
        await downloadBlob(file.getBlobUrl(), attachment.name, attachment.mimeType);
        return;
      }
    }
    if (!attachment.cachedUrl) {
      attachment.cachedUrl = await getDownloadUrl(attachment);
    }
    window.open(attachment.cachedUrl, '_blank');
  };

  const isImage = (mimeType: string) => {
    return mimeType.split('/')[0] === 'image';
  };

  // noinspection HtmlUnknownAttribute
  root.appendChild(makeElement<HTMLTableElement>(html`
    <table class="max-w-4xl px-4">
      <colgroup>
        <col><col><col><col>
      </colgroup>
      <thead>
        ${['name', 'date', 'size'].map((col) => html`
          <th
              class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in 
              hover:bg-token-main-surface-secondary"
              onclick=${() => onColumnClick(col)}
          >
            ${getColumn(col)}
          </th>
        `)}
      </thead>
      <tbody>
        ${tabsState.displayResults.map((file) => html`
          <tr class="hover:bg-token-main-surface-secondary duration-200">
            <td title="${file.name}" class="truncate">${truncateMiddle(file.name, 30)}</td>
            <td>${formatDate(file.date)}</td>
            <td>${formatSize(file.size)}</td>
            <td>
              <div class="flex items-center justify-end">
                <button
                    class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in 
                    hover:bg-white active:scale-[0.9] dark:bg-transparent dark:hover:bg-gray-700"
                    title="${chrome.i18n.getMessage('files_preview')}"
                    onclick=${() => onPreviewClick(file)}
                    .disabled=${!isImage(file.mimeType)}
                >
                  ${unsafe(PreviewIcon)}
                </button>
                <button
                    class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in 
                    hover:bg-white active:scale-[0.9] dark:bg-transparent dark:hover:bg-gray-700"
                    title="${chrome.i18n.getMessage('files_download')}"
                    onclick=${() => onDownloadClick(file)}
                >
                  ${unsafe(DownloadIcon)}
                </button>
              </div>
            </td>
          </tr>
        `)}
      </tbody>
    </table>
  `));

  return root;
};

const createPageHeader = () => makeElement<HTMLDivElement>(html`
  <header class="flex w-full items-center justify-between h-header-height 
  bg-transparent sticky top-0 z-20 p-4 max-md:hidden">
    <div class="flex items-center">
      <h1 class="px-2 text-lg font-normal select-none">
        ${chrome.i18n.getMessage('files_title')}
      </h1>
    </div>
  </header>
`);

const createFiltersContainer = (root?: HTMLDivElement) => {
  if (!root) {
    root = document.getElementById('tweaker-files-filters-root') as HTMLDivElement;
    if (!root) {
      root = document.createElement('div');
      root.id = 'tweaker-files-filters-root';
      root.className = 'flex w-full max-w-4xl';
    }
  }
  root.innerHTML = '';

  const onRoleClick = async (fromRole: TabState['fromRole']) => {
    tabsState.fromRole = fromRole;
    tabsState.attachments = await getAttachments();
    searchData();
    sortData();
    createFiltersContainer(root);
    createFilesTable();
  };

  const onSearchInput = (e: InputEvent) => {
    searchData((e.target as HTMLInputElement).value);
    sortData();
    createFilesTable();
  };

  root.appendChild(makeElement<HTMLDivElement>(html`
    <div class="tweaker-files-filters flex w-full max-w-4xl items-center justify-between bg-transparent">
      <div class="search-bar w-full">
        <input
            class="w-full placeholder:text-token-text-tertiary border-none bg-transparent 
            focus:border-transparent focus:ring-0 focus:outline-hidden"
            placeholder="${chrome.i18n.getMessage('files_search_placeholder')}"
            oninput=${onSearchInput}
        />
      </div>
      <div class="filters-buttons flex flex-row">
        <button
            class=${`__menu-item hoverable justify-between ${tabsState.fromRole === 'user' ? 'active' : ''}`}
            onclick=${() => onRoleClick('user')}
        >
          ${chrome.i18n.getMessage('files_filter_user')}
        </button>
        <button
            class=${`__menu-item hoverable justify-between ${tabsState.fromRole === 'assistant' ? 'active' : ''}`}
            onclick=${() => onRoleClick('assistant')}
        >
          ${chrome.i18n.getMessage('files_filter_assistant')}
        </button>
      </div>
    </div>
  `));

  return root;
};

const createOpenFilesButton = () => makeElement<HTMLDivElement>(html`
  <div id="tweaker-files-button" class="tweaker-files-button __menu-item hoverable justify-between">
    <div class="flex min-w-0 items-center gap-1.5">
      <div class="flex items-center justify-center group-disabled:opacity-50 group-data-disabled:opacity-50 icon">
        ${unsafe(FilesIcon)}
      </div>
      <div class="flex min-w-0 grow items-center gap-2.5 group-data-no-contents-gap:gap-0">
        <div class="truncate">
          ${chrome.i18n.getMessage('files_title')}
        </div>
      </div>
    </div>
    <${Loader} ...${{ className: 'trailing text-token-text-tertiary' }} />
  </div>
`);

const createNoFilesFoundContainer = () => makeElement<HTMLDivElement>(html`
  <div id="tweaker-files-table" class="tweaker-files-empty flex h-full w-full items-center 
  justify-center text-token-text-tertiary">
    <div>${chrome.i18n.getMessage('no_files_found')}</div>
  </div>
`);

const openFilesTable = async (mainElement: HTMLDivElement) => {
  tabsState.attachments = await getAttachments();

  if (!tabsState.attachments?.length) {
    mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.display = 'none');
    mainElement.appendChild(createNoFilesFoundContainer());
    return;
  }

  searchData();
  sortData();

  const table = createFilesTable();
  const header = createPageHeader();
  const filters = createFiltersContainer();

  const container = document.createElement('div');
  container.id = 'tweaker-files-table';
  container.className = 'tweaker-files-table flex h-full w-full flex-1 flex-col items-center justify-self-center';
  container.appendChild(header);
  container.appendChild(filters);
  container.appendChild(table);

  mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.display = 'none');
  mainElement.appendChild(container);
};

const closeFilesTable = async (mainElement: HTMLDivElement) => {
  mainElement.removeAttribute('tweaker-open-files');
  mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.removeProperty('display'));
  document.getElementById('tweaker-files-table')?.remove();
};

const injectMainElements = (button: HTMLDivElement) => {
  const menu = document.getElementsByTagName('aside')[0] as HTMLDivElement;
  menu.appendChild(button);
  return document.getElementsByTagName('main')[0] as HTMLDivElement;
};

const initPiP = async () => {
  tabsState.videoElement = document.createElement('video');
  tabsState.canvasElement = document.createElement('canvas');
  tabsState.ctx = tabsState.canvasElement.getContext('2d');
  if (FIREFOX) {
    tabsState.filePreview = new FilePreview(10, 10);
  }
};

const main = async () => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX)) {
    return;
  }

  let mainElement = document.getElementsByTagName('main')[0] as HTMLDivElement | null;
  const button = createOpenFilesButton();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const node = mutation.addedNodes[0] as HTMLElement;
      if (node?.nodeType === Node.ELEMENT_NODE && node.matches('div:has(nav)')) {
        if (!document.getElementById('tweaker-files-button')) {
          mainElement = injectMainElements(button);
        }
      }
    }
  });

  observer.observe(document.body, { childList: true });
  mainElement = injectMainElements(button);

  let ignore = false;
  button.addEventListener('click', async () => {
    if (ignore || !mainElement) {
      return;
    }
    if (!mainElement.getAttribute('tweaker-open-files')) {
      mainElement.setAttribute('tweaker-open-files', 'true');
      ignore = true;
      button.classList.add('loading');
      await openFilesTable(mainElement);
      button.classList.remove('loading');
      setTimeout(() => ignore = false, 500);
    } else {
      await closeFilesTable(mainElement);
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'historyStateUpdated') {
      closeFilesTable(mainElement!);
    }
  });
};

Promise.all([
  main(),
  initPiP(),
]).then();
