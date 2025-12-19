/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import type { DB } from '@/services/db';

export const sendProxyDbRequest = async <M extends keyof DB>(method: M, args: Parameters<DB[M]>) => {
  const result = await chrome.runtime.sendMessage({ target: 'background', type: 'dbRequest', data: { method, args } });
  return result as Awaited<ReturnType<DB[M]>>;
};
