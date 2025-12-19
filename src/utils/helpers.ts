/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export const utf8ToBase64 = (str: string) => {
  const bytes = new TextEncoder().encode(str); // UTF-8 -> Uint8Array
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(bin);
};

export const formatDate = (dateStr: string | Date) => {
  const date = new Date(dateStr);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const parseTimestamp = (ts: number | string | null) => {
  if (ts && typeof ts === 'number' && !Number.isInteger(ts)) {
    return new Date(ts * 1e3);
  }
  return ts ? new Date(ts) : new Date();
};

export const formatSize = (bytes: number) => {
  if (!bytes) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
};

export const truncateMiddle = (str: string, maxLength: number) => {
  if (str.length <= maxLength) {
    return str;
  }
  const half = Math.floor((maxLength - 3) / 2);
  return str.slice(0, half) + '…' + str.slice(-half);
};

export const waitForElement = <T extends Element>(selector: string, parent?: Element) => {
  if (!parent) {
    parent = document.body;
  }
  return new Promise<T>((resolve) => {
    const el = parent.querySelector<T>(selector);
    if (el) {
      return resolve(el);
    }
    const observer = new MutationObserver(() => {
      const el = parent.querySelector<T>(selector);
      if (el) {
        resolve(el);
        observer.disconnect();
      }
    });
    observer.observe(parent, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  });
};

export const isCdnUrl = (url: URL) => {
  return url.pathname.startsWith('/cdn/');
};

export const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

export function initStorageData<T extends object>(data: T, initConfig: T) {
  for (const key of Object.keys(initConfig) as (keyof T)[]) {
    if (data[key] === undefined) {
      data[key] = initConfig[key] as never;
    }
  }
  return data;
}
