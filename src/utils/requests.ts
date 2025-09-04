/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import * as config from '@/config';

type RequestMethod = 'GET' | 'POST';

let siteLanguage: string = config.SITE_LANGUAGES[0];

export async function sendApiRequest<T>(
  url: string, method: RequestMethod, data?: any,
): Promise<{ data: T, status: number }> {
  const res = await fetch(`${config.SITE_URL}${config.API_PATH}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  data = await res.json();
  return { data, status: res.status };
}

export const initSiteLanguage = async () => {
  const list = await chrome.i18n.getAcceptLanguages();
  for (const l of list) {
    if (config.SITE_LANGUAGES.includes(l)) {
      siteLanguage = l; break;
    } else if (config.SITE_LANGUAGES.includes(l.split('-')[0])) {
      siteLanguage = l.split('-')[0]; break;
    }
  }
};

export const getSiteUrl = (path: string) => `${config.SITE_URL}/${siteLanguage}${path}`;
