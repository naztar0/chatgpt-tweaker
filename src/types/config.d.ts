/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

interface Patch {
  re: RegExp;
  to: string;
}

interface Config {
  ok: boolean;
  remoteMatches: number[];
  localMatches: number[];
  scriptsCount: number;
  scriptsUrls: string[];
  authToken?: string;
  killSwitched?: boolean;
}
