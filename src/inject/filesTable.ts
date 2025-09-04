/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html, unsafe } from 'uhtml';
import { Loader } from '@/components/loader';
import { makeElement } from '@/utils/inject/template';
import { sendGptApiRequest } from '@/utils/inject/requests';
import { openImageInPIP } from '@/utils/inject/pip';
import { getConfig, getSettings } from '@/utils/inject/storage';
import { formatDate, formatSize, truncateMiddle } from '@/utils/helpers';
import { FIREFOX } from '@/config';
import FilesIcon from '@/assets/files.svg?raw';
import PreviewIcon from '@/assets/preview.svg?raw';
import DownloadIcon from '@/assets/download.svg?raw';
import '@/styles/filesTable.css';

interface TabState {
  config: Config | null;
  settings: Settings | null;
  filesData: FileData[];
  orderBy: 'asc' | 'desc';
  sortBy: 'name' | 'date' | 'size';
  videoElement: HTMLVideoElement | null;
  canvasElement: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
}

const tabsState: TabState = {
  config: null,
  settings: null,
  filesData: [],
  orderBy: 'desc',
  sortBy: 'date',
  videoElement: null,
  canvasElement: null,
  ctx: null,
};

interface FileData {
  id: string;
  name: string;
  creation_time: string;
  size: number;
  variants?: {
    sanitized_image?: Object; // if present, it's an image
  };
  // own properties
  cachedUrl?: string;
}

interface DownloadData {
  status: string;
  download_url: string;
  file_name: string;
  mime_type: string | null;
  file_size_bytes: number | null;
}

const refreshConfig = async () => {
  const storage = await getConfig();
  tabsState.config = storage.config;
};

const refreshSettings = async () => {
  const storage = await getSettings();
  tabsState.settings = storage.settings;
};

const getFiles = async () => {
  await refreshConfig();
  const { data } = await sendGptApiRequest<{ files: FileData[] }>('/files', 'GET', tabsState.config?.authToken);
  return data.files;
};

const getDownloadUrl = async (fileId: string) => {
  const { data } = await sendGptApiRequest<DownloadData>(`/files/download/${fileId}?inline=false`, 'GET', tabsState.config?.authToken);
  return data.download_url;
};

const sortData = (sortBy: TabState['sortBy'], invertOrder = false) => {
  if (invertOrder && sortBy === tabsState.sortBy) {
    tabsState.orderBy = tabsState.orderBy === 'desc' ? 'asc' : 'desc';
  }
  tabsState.sortBy = sortBy;
  if (sortBy === 'name') {
    tabsState.filesData.sort((a, b) => (
        tabsState.orderBy === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    ));
  }
  if (sortBy === 'size') {
    tabsState.filesData.sort((a, b) => (
      tabsState.orderBy === 'asc' ? a.size - b.size : b.size - a.size
    ));
  }
  if (sortBy === 'date') {
    tabsState.filesData.sort((a, b) => (
      tabsState.orderBy === 'asc' ?
        new Date(a.creation_time).getTime() - new Date(b.creation_time).getTime() :
        new Date(b.creation_time).getTime() - new Date(a.creation_time).getTime()
    ));
  }
};

const createFilesTable = (root?: HTMLDivElement) => {
  if (!root) {
    root = document.createElement('div');
  }
  root.innerHTML = '';

  const getColumn = (col: string) => {
    const colName = chrome.i18n.getMessage(`files_col_${col}`);
    return tabsState.sortBy === col ? `${colName} ${tabsState.orderBy === 'asc' ? '↑' : '↓'}` : colName;
  };

  const onColumnClick = (col: string) => {
    sortData(col as TabState['sortBy'], true);
    createFilesTable(root);
  };

  const onPreviewClick = async (file: FileData) => {
    if (!file.cachedUrl) {
      file.cachedUrl = await getDownloadUrl(file.id);
    }
    await openImageInPIP(file.cachedUrl, tabsState.canvasElement!, tabsState.ctx!, tabsState.videoElement!);
  };

  const onDownloadClick = async (file: FileData) => {
    if (!file.cachedUrl) {
      file.cachedUrl = await getDownloadUrl(file.id);
    }
    window.open(file.cachedUrl, '_blank');
  };

  root.appendChild(makeElement<HTMLTableElement>(html`
    <table class="max-w-4xl px-4">
      <colgroup>
        <col><col><col><col>
      </colgroup>
      <thead>
        ${['name', 'date', 'size'].map((col) => html`
          <th
              class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in hover:bg-token-main-surface-secondary"
              onclick=${() => onColumnClick(col)}
          >
            ${getColumn(col)}
          </th>
        `)}
      </thead>
      <tbody>
        ${tabsState.filesData.map((file) => html`
          <tr class="hover:bg-token-main-surface-secondary duration-200">
            <td title="${file.name}" class="truncate">${truncateMiddle(file.name, 30)}</td>
            <td>${formatDate(file.creation_time)}</td>
            <td>${formatSize(file.size)}</td>
            <td>
              <div class="flex items-center justify-end">
                <button
                    class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in hover:bg-white active:scale-[0.9] dark:bg-transparent dark:hover:bg-gray-700"
                    title="${chrome.i18n.getMessage('files_preview')}"
                    onclick=${() => onPreviewClick(file)}
                >
                  ${unsafe(PreviewIcon)}
                </button>
                <button
                    class="text-token-text-primary rounded-lg px-3 py-2 transition-transform duration-100 ease-in hover:bg-white active:scale-[0.9] dark:bg-transparent dark:hover:bg-gray-700"
                    title="${chrome.i18n.getMessage('files_download')}"
                    onclick=${() => onDownloadClick(file)}
                >
                  ${unsafe(DownloadIcon)}
                </button>
              </div>
            </td>
          </tr>
        `)}
      </tbody>
    </table>
  `));

  return root;
};

const createPageHeader = () => makeElement<HTMLDivElement>(html`
  <header class="flex w-full items-center justify-between h-header-height bg-transparent sticky top-0 z-20 p-4 max-md:hidden">
    <div class="flex items-center">
      <h1 class="px-2 text-lg font-normal select-none">
        ${chrome.i18n.getMessage('files_title')}
      </h1>
    </div>
  </header>
`);

const createOpenFilesButton = () => makeElement<HTMLDivElement>(html`
  <div id="tweaker-files-button" class="tweaker-files-button __menu-item hoverable justify-between">
    <div class="flex min-w-0 items-center gap-1.5">
      <div class="flex items-center justify-center group-disabled:opacity-50 group-data-disabled:opacity-50 icon">
        ${unsafe(FilesIcon)}
      </div>
      <div class="flex min-w-0 grow items-center gap-2.5 group-data-no-contents-gap:gap-0">
        <div class="truncate">
          ${chrome.i18n.getMessage('files_title')}
        </div>
      </div>
    </div>
    <${Loader} ...${{ className: 'trailing text-token-text-tertiary' }} />
  </div>
`);

const createNoFilesFoundContainer = () => makeElement<HTMLDivElement>(html`
  <div id="tweaker-files-table" class="tweaker-files-empty flex h-full w-full items-center justify-center text-token-text-tertiary">
    <div>${chrome.i18n.getMessage('no_files_found')}</div>
  </div>
`);

const openFilesTable = async (mainElement: HTMLDivElement) => {
  tabsState.filesData = await getFiles();

  if (!tabsState.filesData?.length) {
    mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.display = 'none');
    mainElement.appendChild(createNoFilesFoundContainer());
    return;
  }

  sortData(tabsState.sortBy);
  const table = createFilesTable();
  const header = createPageHeader();

  const container = document.createElement('div');
  container.id = 'tweaker-files-table';
  container.className = 'tweaker-files-table flex h-full w-full flex-1 flex-col items-center justify-self-center';
  container.appendChild(header);
  container.appendChild(table);

  mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.display = 'none');
  mainElement.appendChild(container);
};

const closeFilesTable = async (mainElement: HTMLDivElement) => {
  mainElement.removeAttribute('tweaker-open-files');
  mainElement.childNodes.forEach((child) => (child as HTMLDivElement).style.removeProperty('display'));
  document.getElementById('tweaker-files-table')?.remove();
};

const injectMainElements = (button: HTMLDivElement) => {
  const menu = document.getElementsByTagName('aside')[0] as HTMLDivElement;
  menu.appendChild(button);
  return document.getElementsByTagName('main')[0] as HTMLDivElement;
};

const initPiP = async () => {
  tabsState.videoElement = document.createElement('video');
  tabsState.canvasElement = document.createElement('canvas');
  tabsState.ctx = tabsState.canvasElement.getContext('2d');
};

const main = async () => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX)) {
    return;
  }

  let mainElement = document.getElementsByTagName('main')[0] as HTMLDivElement | null;
  const button = createOpenFilesButton();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const node = mutation.addedNodes[0] as HTMLElement;
      if (node?.nodeType === Node.ELEMENT_NODE && node.matches('div:has(nav)')) {
        if (!document.getElementById('tweaker-files-button')) {
          mainElement = injectMainElements(button);
        }
      }
    }
  });

  observer.observe(document.body, { childList: true });
  mainElement = injectMainElements(button);

  let ignore = false;
  button.addEventListener('click', async () => {
    if (ignore || !mainElement) {
      return;
    }
    if (!mainElement.getAttribute('tweaker-open-files')) {
      mainElement.setAttribute('tweaker-open-files', 'true');
      ignore = true;
      button.classList.add('loading');
      await openFilesTable(mainElement);
      button.classList.remove('loading');
      setTimeout(() => ignore = false, 500);
    } else {
      await closeFilesTable(mainElement);
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'historyStateUpdated') {
      closeFilesTable(mainElement!);
    }
  });
};

Promise.all([
  main(),
  initPiP(),
]).then();
