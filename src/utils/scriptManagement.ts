/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { sendApiRequest } from '@/utils/requests';
import { FIREFOX } from '@/config';

const initConfig: Config = {
  ok: false,
  scriptsCount: 0,
  scriptsUrls: [],
};

export const refreshConfig = async () => {
  try {
    const res = await sendApiRequest<Config>('/config', 'GET');
    if (res.status === 200) {
      await updateConfig(res.data);
    } else {
      await updateConfig({ ok: false });
    }
  } catch {
    await updateConfig({ ok: false });
  }
};

export const getConfig = async () => {
  let storage = await chrome.storage.local.get<{ config: Config }>(['config']);
  if (!storage?.config) {
    await chrome.storage.local.set({ config: initConfig });
    storage = await chrome.storage.local.get<{ config: Config }>(['config']);
  }
  return storage.config;
};

export const getConfigSync = ()=> {
  const config = localStorage.getItem('config');
  if (!config) {
    return initConfig;
  }
  return JSON.parse(config) as Config;
};

export const updateConfig = async (update: Partial<Config>) => {
  const config = await getConfig();
  await chrome.storage.local.set({ config: { ...config, ...update } });
  if (FIREFOX) {
    localStorage.setItem('config', JSON.stringify({ ...config, ...update }));
  }
};
