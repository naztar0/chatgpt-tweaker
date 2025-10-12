/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export const debuggerAttachedTabs = new Set<number>();
export const debuggerRootFetchedTabs = new Set<number>();
export const debuggerScriptsCount: { target: number, current: number } = { target: 0, current: 0 };
