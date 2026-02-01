/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export const DEV: boolean = import.meta.env.DEV;
export const FIREFOX: boolean = import.meta.env.VITE_FIREFOX === 'true';
export const SITE_LANGUAGES: string[] = import.meta.env.VITE_SITE_LANGUAGES.split(',');
export const SITE_URL: string = import.meta.env.VITE_SITE_URL;

export const API_PATH: string = '/api/v1';
export const ON_INSTALL_PATH: string = '/welcome';
export const SUPPORT_PATH: string = '/faq';

export const TARGET_URL = 'https://chatgpt.com';
export const TARGET_URL_RE = /^https?:\/\/(www\.)?chatgpt\.com.*$/;
export const TARGET_URL_PM = '*://chatgpt.com/*';
export const STATIC_URL_PM = '*://*.oaistatic.com/assets/*';

export const TOTAL_PATCHES = 4;
