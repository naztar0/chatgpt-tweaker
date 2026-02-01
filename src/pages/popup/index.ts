/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html, render, unsafe } from 'uhtml';
import { Switch } from '@/components/switch';
import { reloadAllTargets } from '@/utils/tabManagement';
import { updateSettings, getSettings } from '@/utils/settingsManagement';
import { getConfig, updateConfig } from '@/utils/scriptManagement';
import { getSiteUrl, initSiteLanguage } from '@/utils/requests';
import { FIREFOX, SUPPORT_PATH, TOTAL_PATCHES, TARGET_URL_RE } from '@/config';
import HelpIcon from '@/assets/help.svg?raw';
import './index.css';

const getCurrentTab = (): Promise<chrome.tabs.Tab> => {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs[0]);
    });
  });
};

const main = async () => {
  await initSiteLanguage();
  const settings = await getSettings();
  const config = await getConfig();
  const currentTab = await getCurrentTab();

  const showStatus = TARGET_URL_RE.test(currentTab.url || '') && (settings.diagnosticMode || FIREFOX);

  const updateSettingsAndReload = async (update: Partial<typeof settings>) => {
    await updateSettings(update);
    await reloadAllTargets();
  };

  const settingsFields = [
    {
      enabled: !FIREFOX,
      label: chrome.i18n.getMessage('settings_enable_diagnostic_mode'),
      value: settings.diagnosticMode,
      callback: async (e: InputEvent) => {
        await updateConfig({ killSwitched: false });
        await updateSettingsAndReload({ diagnosticMode: (e.target as HTMLInputElement).checked });
      },
    },
    {
      enabled: true,
      label: chrome.i18n.getMessage('settings_open_image_prompts_by_default'),
      value: settings.openImagePromptsByDefault,
      callback: (e: InputEvent) =>
        updateSettings({ openImagePromptsByDefault: (e.target as HTMLInputElement).checked }),
    },
    {
      enabled: true,
      label: chrome.i18n.getMessage('settings_save_files_locally'),
      value: settings.saveFilesLocally,
      callback: (e: InputEvent) =>
        updateSettings({ saveFilesLocally: (e.target as HTMLInputElement).checked }),
    },
  ];

  const isDefinitelyBroken = !config.ok || config.killSwitched;

  const workingPatches = !isDefinitelyBroken ? Math.round(config.localMatches.length * 100 / TOTAL_PATCHES) : 0;
  let statusColor: string;
  if (workingPatches < 30) {
    statusColor = 'red';
  } else if (workingPatches < 60) {
    statusColor = 'orange';
  } else if (workingPatches < 100) {
    statusColor = 'yellow';
  } else {
    statusColor = 'green';
  }

  const switchStatusOpened = () => {
    const status = document.getElementById('patches-list');
    if (!status?.classList.contains('hidden')) {
      status?.classList.add('hidden');
    } else {
      status?.classList.remove('hidden');
    }
  };

  render(document.body, () => html`
    <div class="container">
      <div class="header">
        <h1 class="title">${chrome.i18n.getMessage('extension_name')}</h1>
        <a
            class="link"
            href=${getSiteUrl(SUPPORT_PATH)}
            target="_blank"
            title=${chrome.i18n.getMessage('support')}
        >
          ${unsafe(HelpIcon)}
        </a>
      </div>
      ${settingsFields.filter((field) => field.enabled).map((field) => html`
        <${Switch} ...${{ label: field.label, value: field.value, callback: field.callback }} />
      `)}
      <div class=${`divider ${showStatus ? '' : 'hidden'}`} />
      <button
          class=${`status ${statusColor} ${showStatus ? '' : 'hidden'}`} 
          onclick=${switchStatusOpened}
      >
        <div class="dot" />
        <span>${chrome.i18n.getMessage('functional_patches', workingPatches.toString())}</span>
      </button>
      <div class="patches-list hidden" id="patches-list">
        ${[...Array(TOTAL_PATCHES).keys()].map((_, i) => {
          const match = i + 1;
          let statusIcon: string, statusColor: string;
          if (!isDefinitelyBroken) {
            if (config.localMatches.includes(match)) {
              statusColor = 'green';
              statusIcon = '✓';
            } else if (!config.localMatches.includes(match) && config.remoteMatches.includes(match)) {
              statusColor = 'orange';
              statusIcon = '✗';
            } else {
              statusColor = 'red';
              statusIcon = '✗';
            }
          } else {
            statusColor = 'red';
            statusIcon = '✗';
          }
          return html`
            <div class=${`patch ${statusColor}`}>
              <span>${statusIcon}</span>
              <span>${chrome.i18n.getMessage(`patch_title_${match}`)}</span>
            </div>
          `;
        })}
        <div class="legend">
          <div class="item">
            <div class="dot green" />
            <span>${chrome.i18n.getMessage('patches_legend_1')}</span>
          </div>
          <div class="item">
            <div class="dot red" />
            <span>${chrome.i18n.getMessage('patches_legend_2')}</span>
          </div>
          <div class="item">
            <div class="dot orange" />
            <span>${chrome.i18n.getMessage('patches_legend_3')}</span>
          </div>
        </div>
      </div>
    </div>
  `);
};

Promise.all([
  main(),
]).then();
