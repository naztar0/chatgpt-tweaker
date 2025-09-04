/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html, render, unsafe } from 'uhtml';
import { Switch } from '@/components/switch';
import { reloadAllTargets } from '@/utils/tabManagement';
import { updateSettings, getSettings } from '@/utils/settingsManagement';
import { getSiteUrl, initSiteLanguage } from '@/utils/requests';
import { FIREFOX, SUPPORT_PATH } from '@/config';
import HelpIcon from '@/assets/help.svg?raw';
import './index.css';

const main = async () => {
  await initSiteLanguage();
  const settings = await getSettings();

  const updateSettingsAndReload = async (update: Partial<typeof settings>) => {
    await updateSettings(update);
    await reloadAllTargets();
  };

  const settingsFields = [
    {
      enabled: !FIREFOX,
      label: chrome.i18n.getMessage('settings_enable_diagnostic_mode'),
      value: settings.diagnosticMode,
      callback: (e: InputEvent) => updateSettingsAndReload({ diagnosticMode: (e.target as HTMLInputElement).checked }),
    },
    {
      enabled: true,
      label: chrome.i18n.getMessage('settings_open_image_prompts_by_default'),
      value: settings.openImagePromptsByDefault,
      callback: (e: InputEvent) => updateSettings({ openImagePromptsByDefault: (e.target as HTMLInputElement).checked }),
    },
  ];

  render(document.body, () => html`
    <div class="container">
      <h1 class="title">${chrome.i18n.getMessage('extension_name')}</h1>
      ${settingsFields.filter((field) => field.enabled).map((field) => html`
        <${Switch} ...${{ label: field.label, value: field.value, callback: field.callback }} />
      `)}
      <div class="divider" />
      <a class="link" href=${getSiteUrl(SUPPORT_PATH)} target="_blank">
        ${unsafe(HelpIcon)}
        ${chrome.i18n.getMessage('support')}
      </a>
    </div>
  `);
};

Promise.all([
  main(),
]).then();
