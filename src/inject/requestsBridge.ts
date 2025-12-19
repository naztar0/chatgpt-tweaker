/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { sendGptApiRequest } from '@/utils/inject/requests';
import { getConfig, getSettings } from '@/utils/inject/storage';
import { FIREFOX } from '@/config';

interface TabState {
  config: Config | null;
  settings: Settings | null;
}

const tabsState: TabState = {
  config: null,
  settings: null,
};

const refreshConfig = async () => {
  tabsState.config = await getConfig();
};

const refreshSettings = async () => {
  tabsState.settings = await getSettings();
};

const sendRequest = async <T>(path: string, method: RequestMethod, data?: any)  => {
  await refreshConfig();
  const { data: res } = await sendGptApiRequest<T>(path, method, tabsState.config?.authToken, data);
  return res;
};

const main = async () => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX)) {
    return;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.target !== 'requestsBridge') {
      return;
    }
    const { type, data } = message;
    if (type === 'sendGptApiRequest') {
      sendRequest(data.path, data.method, data.data).then(sendResponse).catch(sendResponse);
    }
  });
};

Promise.all([
  main(),
]).then();
