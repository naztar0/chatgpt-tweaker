/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export const getConfig = async () => chrome.storage.local.get<{ config: Config }>(['config']);

export const getSettings = async () => chrome.storage.local.get<{ settings: Settings }>(['settings']);
