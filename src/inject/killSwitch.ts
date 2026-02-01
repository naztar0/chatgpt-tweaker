/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { getConfig, getSettings, updateConfig, updateSettings } from '@/utils/inject/storage';
import { sleep } from '@/utils/helpers';
import { FIREFOX} from '@/config';

interface TabState {
  config: Config | null;
  settings: Settings | null;
}

const tabsState: TabState = {
  config: null,
  settings: null,
};

const refreshConfig = async () => {
  tabsState.config = await getConfig();
};

const refreshSettings = async () => {
  tabsState.settings = await getSettings();
};

// <div>
//   <h2>Content failed to load</h2>
//   <button>
//     <div>Try again</div>
//   </button>
// </div>
const checkIfFTLBanner = () => {
  return !!document.querySelector('body > div > h2 + button > div');
};

// not reliable yet ¯\_(ツ)_/¯
const checkIfProfileAvailable = async () => {
  for (let i = 0; i < 10; i++) {
    const profileContainer = document.querySelector('nav > div:last-child > div.relative');
    if (!profileContainer || profileContainer.querySelector('& > div')) {
      return true;
    }
    await sleep(1e3);
  }
  return false;
};

const main = async () => {
  await refreshSettings();
  await refreshConfig();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX) || tabsState.config?.killSwitched) {
    setTimeout(main, 2e3);
    return;
  }

  if (checkIfFTLBanner()) {
    await updateSettings({ diagnosticMode: false });
    await updateConfig({ killSwitched: true });
    window.location.reload();
  }
  setTimeout(main, 2e3);
};

Promise.all([
  main(),
]).then();
