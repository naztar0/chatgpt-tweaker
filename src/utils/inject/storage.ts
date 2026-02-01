/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { initStorageData } from '@/utils/helpers';
import { initConfig, initSettings } from '@/utils/initialData';
import { FIREFOX } from '@/config';

export const getConfig = async () => chrome.storage.local.get<{ config: Config }>(['config'])
  .then((value) => initStorageData(value.config, initConfig));

export const getSettings = async () => chrome.storage.local.get<{ settings: Settings }>(['settings'])
  .then((value) => initStorageData(value.settings, initSettings));

export const updateConfig = async (update: Partial<Config>) => {
  const config = await getConfig();
  await chrome.storage.local.set({ config: { ...config, ...update } });
  if (FIREFOX) {
    localStorage.setItem('config', JSON.stringify({ ...config, ...update }));
  }
};

export const updateSettings = async (update: Partial<Settings>) => {
  const settings = await getSettings();
  await chrome.storage.local.set({ settings: { ...settings, ...update } });
};
