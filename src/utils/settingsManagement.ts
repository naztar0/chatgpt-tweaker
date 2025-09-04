/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

const initSettings: Settings = {
  diagnosticMode: false,
  openImagePromptsByDefault: true,
};

export const getSettings = async () => {
  let storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  if (!storage?.settings) {
    await chrome.storage.local.set({ settings: initSettings });
    storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  }
  return storage.settings;
};

export const updateSettings = async (update: Partial<Settings>) => {
  const settings = await getSettings();
  await chrome.storage.local.set({ settings: { ...settings, ...update } });
};
