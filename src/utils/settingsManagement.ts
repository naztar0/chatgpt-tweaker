/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { initStorageData } from '@/utils/helpers';
import { initSettings } from '@/utils/initialData';

export const getSettings = async () => {
  let storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  if (!storage?.settings) {
    await chrome.storage.local.set({ settings: initSettings });
    storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  }
  return initStorageData(storage.settings, initSettings);
};

export const updateSettings = async (update: Partial<Settings>) => {
  const settings = await getSettings();
  await chrome.storage.local.set({ settings: { ...settings, ...update } });
};
