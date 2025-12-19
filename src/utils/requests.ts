/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import log from 'loglevel';
import { sendGptApiRequest } from '@/services/scripting';
import * as config from '@/config';

let siteLanguage: string = config.SITE_LANGUAGES[0];

export const sendApiRequest = async <T>(
  url: string, method: RequestMethod, data?: any,
): Promise<{ data: T, status: number }> => {
  const res = await fetch(`${config.SITE_URL}${config.API_PATH}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  data = await res.json();
  return { data, status: res.status };
};

export const sendGptApiRequestProxy = async <T>(
  url: string, method: RequestMethod, data?: any,
): Promise<{ data: T, status: number }> => {
  const commonArgs = { status: 'complete' as const, windowType: 'normal' as const };
  const chromiumArgs = { frozen: false };
  const tabsArgs = config.FIREFOX ? commonArgs : { ...commonArgs, ...chromiumArgs };
  const tabs = await chrome.tabs.query(tabsArgs);
  const tab = tabs.find((tab) => tab.url?.startsWith(config.TARGET_URL));
  if (!tab?.id) {
    throw new Error('No tab found');
  }
  const res = await chrome.scripting.executeScript<any, Promise<{ data: T, status: number }>>(
    { target: { tabId: tab.id }, func: sendGptApiRequest, args: [config.TARGET_URL, url, method, data], world: 'MAIN' },
  );
  const result = res[0].result;
  if (!result) {
    log.error(res[0])
    throw new Error('No result');
  }
  return { data: result.data, status: result.status };
};

const mergeLang = (l: string[]) => l.length > 1 ? `${l[0]}_${l[1].toUpperCase()}` : l[0];

const langBaseToFull = () => {
  const map = new Map<string, string>();
  config.SITE_LANGUAGES.forEach((lang) => {
    const split = lang.split('_');
    if (split.length > 1 && !map.has(split[0])) {
      map.set(split[0], lang);
    }
  });
  return map;
};

export const initSiteLanguage = async () => {
  const list = (await chrome.i18n.getAcceptLanguages()).map((l) => l.replace('-', '_').split('_'));
  const baseToFull = langBaseToFull();
  for (const l of list) {
    // en -> en, en_US -> en_US
    if (config.SITE_LANGUAGES.includes(mergeLang(l))) {
      siteLanguage = mergeLang(l);
      break;
    }
    // en_US -> en
    else if (config.SITE_LANGUAGES.includes(l[0])) {
      siteLanguage = l[0];
      break;
    }
    // en -> en_US
    else if (baseToFull.has(l[0])) {
      siteLanguage = baseToFull.get(l[0])!;
      break;
    }
  }
};

export const getSiteUrl = (path: string) => `${config.SITE_URL}/${siteLanguage}${path}`;
