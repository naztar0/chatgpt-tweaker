/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import enabledTempChatButtonIcon from '@/assets/enabledTempChatButtonIcon.svg?raw';
import disabledTempChatButtonIcon from '@/assets/disabledTempChatButtonIcon.svg?raw';

const getTempChatParams = () => {
  const url = new URL(window.location.href);
  const isTempChat = url.searchParams.has('temporary-chat', 'true');
  return { url, isTempChat };
};

const setButtonIcon = (button: HTMLButtonElement, isTempChat: boolean) => {
  if (isTempChat) {
    button.innerHTML = enabledTempChatButtonIcon;
  } else {
    button.innerHTML = disabledTempChatButtonIcon;
  }
};

const switchTempChat = (button: HTMLButtonElement) => {
  const { url, isTempChat } = getTempChatParams();

  if (isTempChat) {
    url.searchParams.delete('temporary-chat');
  } else {
    url.searchParams.set('temporary-chat', 'true');
  }

  setButtonIcon(button, !isTempChat);

  window.history.replaceState({}, '', url.toString());
  window.dispatchEvent(new PopStateEvent('popstate'));
};

const addTempChatButton = async () => {
  const actionsContainer = document.getElementById('conversation-header-actions');

  if (!actionsContainer) {
    return;
  }

  if (actionsContainer?.getElementsByTagName('button').length > 0) {
    return;
  }

  const { isTempChat } = getTempChatParams();

  const button = document.createElement('button');
  button.className = `hover:bg-token-surface-hover flex h-9 w-9 items-center justify-center rounded-lg
  focus-visible:outline-0 disabled:opacity-50 rounded-full!`;
  button.onclick = switchTempChat.bind(null, button);

  setButtonIcon(button, isTempChat);

  actionsContainer.appendChild(button);
};

const runUpdaters = async () => {
  await addTempChatButton();
};

setInterval(runUpdaters, 1e3);
