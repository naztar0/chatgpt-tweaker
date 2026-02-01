/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import log from 'loglevel';
import {
  getConfig,
  getConfigSync,
  updateConfig,
  addLocalMatches,
} from '@/utils/scriptManagement';
import { getSettings } from '@/utils/settingsManagement';
import { utf8ToBase64, isCdnUrl } from '@/utils/helpers';
import {
  debuggerAttachedTabs,
  debuggerRootFetchedTabs,
  debuggerScriptsCount,
} from '@/utils/instantStorage';
import { patches } from '@/patches';
import { TARGET_URL_RE } from '@/config';

const ACCESS_TOKEN_RE = /"accessToken":"(?<value>[\w._-]+)"/;

export const detachDebugger = (tabId: number) => {
  chrome.debugger.detach({ tabId }).catch(log.warn);
  log.debug('debugger detached');
};

const applyPatches = (text: string) => {
  let out = text;
  const matches: number[] = [];
  for (let i = 0; i < patches.length; i++) {
    const { re, to } = patches[i];
    const match = re.test(text);
    if (match) {
      out = out.replace(re, to);
      matches.push(i + 1);
    }
  }
  return { text: out, matches };
};

const sendDebug = (tabId: number, method: string, params: Object, sessionId?: string) => {
  return new Promise((res, rej) => {
    chrome.debugger.sendCommand(
      sessionId ? { ...{ tabId }, sessionId } : { tabId },
      method, params || {},
      r => chrome.runtime.lastError ? rej(chrome.runtime.lastError) : res(r)
    );
  });
};

const initSession = async (tabId: number, tabUrl: string, scriptsUrls: string[], sessionId?: string) => {
  const patterns = [
    ...scriptsUrls.flatMap((url) => [
      { urlPattern: url, requestStage: 'Response' },
    ]),
    ...[
      { urlPattern: tabUrl, requestStage: 'Response' },
    ],
  ];
  await Promise.all([
    sendDebug(tabId, 'Network.enable', {}, sessionId),
    sendDebug(tabId, 'Network.setCacheDisabled', { cacheDisabled: true }, sessionId),
    sendDebug(tabId, 'Fetch.enable', { patterns }, sessionId),
  ]);
};

export const attachDebugger = async (tabId: number, tabUrl: string) => {
  const ready = debuggerAttachedTabs.has(tabId);
  if (ready) {
    debuggerAttachedTabs.delete(tabId);
    return;
  }

  const settings = await getSettings();
  if (!settings.diagnosticMode) {
    return;
  }

  const config = await getConfig();
  if (!config.ok || !config.scriptsUrls.length) {
    return;
  }

  try {
    await chrome.debugger.attach({ tabId }, '1.3');
    setTimeout(() => detachDebugger(tabId), 1e4); // just in case, if no requests will be intercepted
    log.debug('debugger attached');
  } catch (e) {
    log.warn(e);
    return;
  }

  debuggerScriptsCount.target = config.scriptsCount;
  await initSession(tabId, tabUrl, config.scriptsUrls);
  await updateConfig({ localMatches: [] });

  debuggerAttachedTabs.add(tabId);
  debuggerRootFetchedTabs.delete(tabId);

  await chrome.tabs.reload(tabId);
};

export const debugEventHandler = async (
  session: chrome.debugger.DebuggerSession,
  method: string,
  params?: Object,
) => {
  if (method !== 'Fetch.requestPaused' || !params) {
    return;
  }

  const { tabId } = session;
  const { requestId, request, responseStatusCode } = params as DebuggerEventParams;

  if (!tabId || !requestId) {
    return;
  }

  const url = new URL(request.url);

  if (TARGET_URL_RE.test(url.origin)) {
    debuggerRootFetchedTabs.add(tabId);
  }

  // if it's an old request before page reload, we need to ignore it
  if (!debuggerRootFetchedTabs.has(tabId)) {
    await chrome.debugger.sendCommand({ tabId }, 'Fetch.continueRequest', { requestId });
    return;
  }

  log.debug(request);

  if (responseStatusCode < 200 || responseStatusCode >= 300) {
    await chrome.debugger.sendCommand({ tabId }, 'Fetch.continueRequest', { requestId });
    detachDebugger(tabId);
    return;
  }

  const { body, base64Encoded } = await chrome.debugger.sendCommand(
    { tabId }, 'Fetch.getResponseBody', { requestId },
  ) as DebuggerResponseBody;

  // decode into string (expecting identity)
  const raw = base64Encoded ? atob(body) : body;
  const buf = new Uint8Array([...raw].map(c => c.charCodeAt(0)));
  const originalText = new TextDecoder('utf-8').decode(buf);

  if (TARGET_URL_RE.test(url.origin) && !isCdnUrl(url)) {
    await chrome.debugger.sendCommand({ tabId }, 'Fetch.continueRequest', { requestId });
    const match = originalText.match(ACCESS_TOKEN_RE);
    if (match?.groups?.value) {
      updateConfig({ authToken: match?.groups?.value }).then();
    }
    return;
  }

  const patched = applyPatches(originalText);
  addLocalMatches(patched.matches).then();

  if (method === 'Fetch.requestPaused') {
    await chrome.debugger.sendCommand({ tabId }, 'Fetch.fulfillRequest', {
      requestId: requestId,
      responseCode: 200,
      responseHeaders: [
        { name: 'Content-Type', value: 'text/javascript; charset=utf-8' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
      ],
      body: utf8ToBase64(patched.text),
    });
    if (++debuggerScriptsCount.current >= debuggerScriptsCount.target) {
      debuggerScriptsCount.current = 0;
      detachDebugger(tabId);
    }
  }
};

export const onBeforeRequestHandler = (
  details: chrome.webRequest.WebRequestBodyDetails,
): chrome.webRequest.BlockingResponse => {
  const config = getConfigSync();

  if (config.killSwitched) {
    return {};
  }

  const filter = browser.webRequest.filterResponseData(details.requestId);
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const url = new URL(details.url);

  let buf = '';
  filter.ondata = (event) => buf += decoder.decode(event.data, { stream: true });

  filter.onstop = () => {
    let out = buf;

    if (details.type === 'main_frame') {
      const match = out.match(ACCESS_TOKEN_RE);
      if (match?.groups?.value) {
        updateConfig({ authToken: match?.groups?.value }).then();
      }
    }

    if (details.type === 'script') {
      const config = getConfigSync();
      if (config.scriptsUrls.includes(url.origin + url.pathname)) {
        const patched = applyPatches(out);
        out = patched.text;
        addLocalMatches(patched.matches).then();
      }
    }

    filter.write(encoder.encode(out));
    filter.close();
  };

  filter.onerror = () => log.error('StreamFilter error:', filter.error);
  return {};
};
