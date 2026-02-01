/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import log from 'loglevel';
import type { DB } from '@/services/db';
import { File } from '@/services/models';
import { Attachment } from '@/services/models';
import { sendGptApiRequest } from '@/utils/requests';
import { connectDB } from '@/utils/db';
import { getConfig } from '@/utils/scriptManagement';
import { getSettings } from '@/utils/settingsManagement';
import { FIREFOX } from '@/config';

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

const getDownloadUrl = async (attachment: Attachment) => {
  await refreshConfig();
  const params = new URLSearchParams({ inline: 'false' });
  if (attachment.chatType === 'gizmo') {
    params.set('gizmo_id', attachment.chatId);
  }
  const { data } = await sendGptApiRequest<DownloadData>(
    `/files/download/${attachment.id}?${params}`,
    'GET',
    tabsState.config?.authToken,
  );
  return data.download_url;
};

const fetchFileAsBlob = async (url: string) => {
  const response = await fetch(url);
  const blob = await response.blob();

  return { blob, status: response.status };
};

const getAttachments = async (db: DB) => {
  const result = await db.getAttachments('next');
  return result.map((v) => new Attachment(v));
};

export const startFilesDownloader = async () => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX) || !tabsState.settings?.saveFilesLocally) {
    setTimeout(startFilesDownloader, 1e4);
    return;
  }

  try {
    const db = await connectDB();
    const attachments = await getAttachments(db);
    for (const attachment of attachments) {
      if (await db.getFile(attachment.id)) {
        continue;
      }
      log.debug(`Downloading file ${attachment.id}`);
      const url = await getDownloadUrl(attachment);
      if (!url) {
        log.warn(`File ${attachment.id} has no download url, deleting it from database`);
        await db.deleteAttachment(attachment.id);
        continue;
      }
      const { blob, status } = await fetchFileAsBlob(url);
      if ([403, 404].includes(status)) {
        log.debug(`File ${attachment.id} got status ${status}, deleting it from database`);
        await db.deleteAttachment(attachment.id);
        continue;
      }
      if (status !== 200) {
        log.warn(`File ${attachment.id} got status ${status}`);
        continue;
      }
      const file = new File({ id: attachment.id, blob });
      await db.updateFile(file);
    }
  } catch (error) {
    log.warn(error);
    setTimeout(startFilesDownloader, 1e4);
    return;
  }

  setTimeout(startFilesDownloader, 2e5);
};
