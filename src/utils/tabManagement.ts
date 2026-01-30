/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { TARGET_URL_PM } from '@/config';

export const reloadAllTargets = async () => {
  const tabs = await chrome.tabs.query({ url: TARGET_URL_PM });
  for (const tab of tabs) {
    if (tab.id && tab.url) {
      const url = new URL(tab.url);
      if (!url.searchParams.has('temporary-chat', 'true')) {
        await chrome.tabs.reload(tab.id);
      }
    }
  }
};
