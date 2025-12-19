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
  remoteMatches: [],
  localMatches: [],
  scriptsCount: 0,
  scriptsUrls: [],
  killSwitched: false,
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
  return initializeConfig(storage.config);
};

const initializeConfig = (config: Config) => {
  // check all config fields and add missing ones
  for (const key of Object.keys(initConfig) as (keyof Config)[]) {
    if (config[key] === undefined) {
      config[key] = initConfig[key] as never;
    }
  }
  return config;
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

export const addLocalMatches = async (matches: number[]) => {
  const config = await getConfig();
  const localMatches = Array.from(new Set(config.localMatches.concat(matches)));
  await updateConfig({ localMatches });
};
