/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import { join } from 'path';
import manifest from './manifest.json';

export default defineConfig({
  plugins: [crx({ manifest })],
  base: '/',
  resolve: {
    alias: {
      '@': join(__dirname, 'src'),
    }
  },
  server: {
    cors: true,
  },
});
