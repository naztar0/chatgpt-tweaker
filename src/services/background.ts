/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import log from 'loglevel';
import { getConfig, updateConfig, refreshConfig } from '@/utils/scriptManagement';
import { getSettings, updateSettings } from '@/utils/settingsManagement';
import { reloadAllTargets } from '@/utils/tabManagement';
import { getSiteUrl, initSiteLanguage } from '@/utils/requests';
import { startFilesParser } from '@/utils/filesParser';
import { startFilesDownloader } from '@/utils/filesDownloader';
import { proxyDbRequest } from '@/utils/db';
import {
  attachDebugger,
  debugEventHandler,
  detachDebugger,
  onBeforeRequestHandler,
} from '@/utils/requestInterception';
import {
  DEV,
  FIREFOX,
  TARGET_URL_RE,
  TARGET_URL_PM,
  STATIC_URL_PM,
  ON_INSTALL_PATH,
} from '@/config';

log.setLevel(DEV ? log.levels.DEBUG : log.levels.ERROR);

const initialize = () => {
  (async () => {
    await getSettings();
    await initSiteLanguage();
  })();
};

const startWorkers = () => {
  (async () => {
    await startFilesParser();
    await startFilesDownloader();
  })();
};

const addOnInstalledListener = () => {
  chrome.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === 'install') {
      if (!FIREFOX) {
        await initSiteLanguage();
        await chrome.tabs.create({ url: getSiteUrl(ON_INSTALL_PATH), active: true });
      }
      setTimeout(reloadAllTargets, 800);
    } else if (details.reason === 'update') {
      const config = await getConfig();
      if (config.killSwitched) {
        await updateConfig({ killSwitched: false });
        await updateSettings({ diagnosticMode: true });
      }
    }
  });
};

const addOnStartupListener = () => {
  chrome.runtime.onStartup.addListener(() => {
    setTimeout(reloadAllTargets, 800);
  });
};

const addConfigUpdater = () => {
  refreshConfig().then(() => setInterval(refreshConfig, 5 * 6e4));
};

const addTabsRemovedListener = () => {
  chrome.tabs.onRemoved.addListener(detachDebugger);
};

const addDebuggerEventListener = () => {
  chrome.debugger.onEvent.addListener(debugEventHandler);
};

const addOnCommittedListener = () => {
  chrome.webNavigation.onCommitted.addListener(({ tabId, url, frameId }) => {
    if (frameId === 0) {
      attachDebugger(tabId, url).then();
    }
  }, { url: [{ urlMatches: TARGET_URL_RE.source }] });
};

const addOnBeforeRequestHandler = () => {
  chrome.webRequest.onBeforeRequest.addListener(
    onBeforeRequestHandler,
    { urls: [TARGET_URL_PM, STATIC_URL_PM], types: ['main_frame', 'script'] },
    ['blocking'],
  );
};

const addOnHistoryStateUpdatedListener = () => {
  chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
    chrome.tabs.sendMessage(details.tabId, { type: 'historyStateUpdated', url: details.url }).then();
  }, { url: [{ urlMatches: TARGET_URL_RE.source }] });
};

const addOnMessageListener = () => {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.target !== 'background') {
      return;
    }
    const { type, data } = message;
    switch (type) {
      case 'dbRequest':
        proxyDbRequest(data.method, data.args).then(sendResponse).catch(sendResponse);
        return true;
    }
  });
};

const addTunnelListener = () => {
  const listener = (onContentMessage: (port: MessagePort, e: MessageEvent) => void) => {
    self.onmessage = (connEstablishedEvt) => {
      if (connEstablishedEvt.data === 'port') {
        connEstablishedEvt.ports[0].onmessage = (messageEvent) =>
          onContentMessage(connEstablishedEvt.ports[0], messageEvent);
        connEstablishedEvt.ports[0].postMessage(null);
      }
    };
  };
  listener(async (port: MessagePort, e: MessageEvent) => {
    const { type, data } = e.data;
    switch (type) {
      case 'getFile':
        proxyDbRequest('getFile', [data])
          .then((file) => port.postMessage({
            type: 'result',
            data: file,
          }));
    }
  });
};

addOnInstalledListener();
addOnStartupListener();
addConfigUpdater();
addOnHistoryStateUpdatedListener();
addOnMessageListener();
addTunnelListener();

if (FIREFOX) {
  addOnBeforeRequestHandler();
} else {
  addTabsRemovedListener();
  addDebuggerEventListener();
  addOnCommittedListener();
}

initialize();
startWorkers();
