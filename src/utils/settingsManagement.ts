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
  saveFilesLocally: true,
};

export const getSettings = async () => {
  let storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  if (!storage?.settings) {
    await chrome.storage.local.set({ settings: initSettings });
    storage = await chrome.storage.local.get<{ settings: Settings }>(['settings']);
  }
  return initializeSettings(storage.settings);
};

const initializeSettings = (settings: Settings) => {
  // check all settings fields and add missing ones
  for (const key of Object.keys(initSettings) as (keyof Settings)[]) {
    if (settings[key] === undefined) {
      settings[key] = initSettings[key] as never;
    }
  }
  return settings;
};

export const updateSettings = async (update: Partial<Settings>) => {
  const settings = await getSettings();
  await chrome.storage.local.set({ settings: { ...settings, ...update } });
};
