/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import log from 'loglevel';
import { Attachment } from '@/services/models';
import { sendGptApiRequest } from '@/utils/requests';
import { connectDB } from '@/utils/db';
import { getConfig } from '@/utils/scriptManagement';
import { getSettings } from '@/utils/settingsManagement';
import { parseTimestamp } from '@/utils/helpers';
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

const getConversations = async () => {
  log.debug('Getting conversations');
  await refreshConfig();
  const db = await connectDB();

  const lastUpdatedChatDate = new Date((await db.getChatState('MAIN'))?.lastUpdateDate || 0);
  const limit = 5;
  let offset = 0;
  const conversations: ConversationItem[] = [];

  log.debug(`Last updated chat date: ${lastUpdatedChatDate}`);

  while (true) {
    const { data, status } = await sendGptApiRequest<Conversations>(
      `/conversations?offset=${offset}&limit=${limit}&order=updated`,
      'GET',
      tabsState.config?.authToken,
    );

    if (status === 401) {
      log.warn('Auth token expired');
      return [];
    }
    if (status >= 400) {
      throw new Error(`API request failed with status ${status} ${data}`);
    }

    log.debug(`Conversations length: ${data.items.length}`);

    const lastUpdatedChatIndex = data.items.toReversed().findIndex((item) =>
      new Date(item.update_time) > lastUpdatedChatDate);
    log.debug(`Last updated chat index: ${data.items.length - lastUpdatedChatIndex}`);

    if (lastUpdatedChatIndex === -1) {
      break;
    }
    conversations.push(...data.items.slice(0, data.items.length - lastUpdatedChatIndex));

    if (data.items.length < limit) {
      break;
    }
    offset += limit;
  }

  log.debug(`Total length: ${conversations.length}`);

  return conversations.reverse();
};

const getConversation = async (id: string) => {
  log.debug(`Getting conversation: ${id}`);
  await refreshConfig();
  const { data } = await sendGptApiRequest<Conversation>(`/conversation/${id}`, 'GET', tabsState.config?.authToken);
  return data;
};

const getGizmos = async () => {
  log.debug('Getting gizmos');
  await refreshConfig();

  let cursor = '';
  const gizmos: GizmoItem[] = [];

  while (true) {
    const { data, status } = await sendGptApiRequest<Gizmos>(
      `/gizmos/snorlax/sidebar?conversations_per_gizmo=5&owned_only=true${cursor ? `&cursor=${cursor}` : ''}`,
      'GET',
      tabsState.config?.authToken,
    );

    if (status === 401) {
      log.warn('Auth token expired');
      return [];
    }
    if (status >= 400) {
      throw new Error(`API request failed with status ${status} ${data}`);
    }

    log.debug(`Gizmos length: ${data.items.length}`);

    gizmos.push(...data.items);

    if (!data.cursor) {
      break;
    }
    cursor = data.cursor;
  }

  log.debug(`Total length: ${gizmos.length}`);

  return gizmos.reverse();
};

const getGizmoConversations = async (gizmoItem: GizmoItem) => {
  const gizmoId = gizmoItem.gizmo.gizmo.id;
  log.debug(`Getting gizmo conversations: ${gizmoId}`);

  await refreshConfig();
  const db = await connectDB();

  let cursor = '0';
  const lastUpdatedChatDate = new Date((await db.getChatState(gizmoId))?.lastUpdateDate || 0);
  const conversations: ConversationItem[] = [];

  log.debug(`Last updated gizmo chat date: ${lastUpdatedChatDate}`);

  log.debug('Checking for inline gizmo conversations');
  const inlineConversations = gizmoItem.conversations.items;
  const lastUpdatedChatIndex = inlineConversations.toReversed().findIndex((item) =>
    new Date(item.update_time) > lastUpdatedChatDate);
  log.debug(`Last updated gizmo chat index: ${inlineConversations.length - lastUpdatedChatIndex}`);

  // if not all conversations are new
  if (lastUpdatedChatIndex !== 0) {
    if (lastUpdatedChatIndex === -1) {
      log.debug('No new gizmo conversations');
      return conversations;
    }
    conversations.push(...inlineConversations.slice(0, inlineConversations.length - lastUpdatedChatIndex));
    log.debug(`Found inline conversations: ${conversations.length}`);

    return conversations.reverse();
  }

  while (true) {
    const { data } = await sendGptApiRequest<GizmoConversations>(
      `/gizmos/${gizmoId}/conversations?cursor=${cursor}`,
      'GET',
      tabsState.config?.authToken,
    );
    log.debug(`Gizmo conversations length: ${data.items.length}`);

    const lastUpdatedChatIndex = data.items.toReversed().findIndex((item) =>
      new Date(item.update_time) > lastUpdatedChatDate);
    log.debug(`Last updated gizmo chat index: ${data.items.length - lastUpdatedChatIndex}`);

    if (lastUpdatedChatIndex === -1) {
      break;
    }
    conversations.push(...data.items.slice(0, data.items.length - lastUpdatedChatIndex));

    if (!data.cursor) {
      break;
    }
    cursor = data.cursor;
  }

  log.debug(`Total length: ${conversations.length}`);

  return conversations.reverse();
};

const saveAttachment = async (
  { chatId, chatTitle, chatType, date, fromUser, fileId, fileSize, fileName, mimeType, chatNodeId, chatNodeIndex }:
  {
    chatId: string,
    chatTitle: string,
    chatType: 'conversation' | 'gizmo',
    date: string | number | null,
    fromUser: boolean,
    fileId: string,
    fileSize: number,
    fileName?: string,
    mimeType?: string,
    chatNodeId?: string,
    chatNodeIndex?: number,
  }) => {
  const attachment = new Attachment({
    id: fileId,
    date: parseTimestamp(date),
    name: fileName || fileId,
    size: fileSize,
    fromRole: fromUser ? 'user' : 'assistant',
    mimeType: mimeType || 'unknown/unknown',
    chatId,
    chatTitle,
    chatType,
    chatNodeId,
    chatNodeIndex,
  });
  const db = await connectDB();
  await db.updateAttachment(attachment.object());
};

const handleConversation = async (conversation: Conversation) => {
  if (!conversation?.mapping) {
    log.debug(`No mapping for conversation: ${conversation.conversation_id}`);
    return;
  }
  for (const nodeData of Object.values(conversation.mapping)) {
    const message = nodeData?.message;
    if (!message) {
      log.debug(`No message for node: ${nodeData.id}`);
      continue;
    }
    // files
    const attachments = message.metadata?.attachments;
    if (attachments?.length) {
      log.debug(`File attachments for node: ${nodeData.id}`);
      log.debug(attachments);
      for (let i = 0; i < attachments.length; i++) {
        await saveAttachment({
          date: message.create_time,
          fromUser: message.author?.role === 'user',
          fileId: attachments[i].id,
          fileSize: attachments[i].size,
          fileName: attachments[i].name,
          mimeType: attachments[i].mime_type,
          chatId: conversation.conversation_id,
          chatTitle: conversation.title,
          chatType: 'conversation',
          chatNodeId: nodeData.id,
          chatNodeIndex: i,
        });
      }
      continue;
    }
    // images
    if (message.content.content_type === 'multimodal_text') {
      log.debug(`Image attachments for node: ${nodeData.id}`);
      log.debug(message.content);
      const attachments = message.content.parts;
      if (!attachments?.length) {
        continue;
      }
      for (let i = 0; i < attachments.length; i++) {
        if (attachments[i].content_type !== 'image_asset_pointer') {
          continue;
        }
        const fileId = attachments[i].asset_pointer.split('://')[1];
        if (!fileId) {
          continue;
        }
        await saveAttachment({
          date: message.create_time,
          fromUser: message.author?.role === 'user',
          fileId,
          fileSize: attachments[i].size_bytes,
          fileName: message.metadata.image_gen_title,
          mimeType: 'image/png',
          chatId: conversation.conversation_id,
          chatTitle: conversation.title,
          chatType: 'conversation',
          chatNodeId: nodeData.id,
          chatNodeIndex: i,
        });
      }
    }
  }
};

export const startFilesParser = async () => {
  await refreshSettings();

  if (!(tabsState.settings?.diagnosticMode || FIREFOX)) {
    setTimeout(startFilesParser, 1e4);
    return;
  }

  try {
    const db = await connectDB();
    const conversations = await getConversations();

    for (const item of conversations) {
      const conversation = await getConversation(item.id);
      await handleConversation(conversation);
      await db.updateChatState({ id: 'MAIN', lastUpdateDate: parseTimestamp(item.update_time) });
    }

    const gizmos = await getGizmos();

    for (const item of gizmos) {
      const gizmo = item.gizmo;
      if (!gizmo.gizmo?.id) {
        continue;
      }

      for (const item of gizmo.files) {
        log.debug(`File attachment for gizmo: ${gizmo.gizmo.id}`);
        log.debug(item);
        await saveAttachment({
          date: gizmo.gizmo.created_at,
          fromUser: true,
          fileId: item.file_id,
          fileSize: item.size,
          fileName: item.name,
          mimeType: item.type,
          chatId: gizmo.gizmo.id,
          chatTitle: gizmo.gizmo.display?.name,
          chatType: 'gizmo',
        });
      }

      const conversations = await getGizmoConversations(item);

      for (const item of conversations) {
        const conversation = await getConversation(item.id);
        await handleConversation(conversation);
        await db.updateChatState({ id: item.id, lastUpdateDate: parseTimestamp(item.update_time) });
        if (item.gizmo_id) {
          await db.updateChatState({ id: item.gizmo_id, lastUpdateDate: parseTimestamp(item.update_time) });
        }
      }
    }
  } catch (error) {
    log.warn(error);
    setTimeout(startFilesParser, 1e4);
    return;
  }

  setTimeout(startFilesParser, 2e5);
};
