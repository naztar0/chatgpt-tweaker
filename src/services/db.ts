/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export class DB {
  private DB_NAME = 'chatgpt-tweaker';
  private DB_VERSION = 1;
  private DB_ATTACHMENTS_STORE = 'attachments';
  private DB_CHATS_STATE_STORE = 'chatsState';
  private DB_FILES_STORE = 'files';
  private db: IDBDatabase | null;

  constructor() {
    this.db = null;
  }

  public async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      request.onerror = (event) => {
        reject(event);
      };
      request.onsuccess = (event) => {
        this.db = request.result;
        resolve(event);
      };
      request.onupgradeneeded = (event) => {
        this.db = request.result;

        if (event.oldVersion < 1) {
          const attachmentsStore = this.db.createObjectStore(this.DB_ATTACHMENTS_STORE, { keyPath: 'id' });
          attachmentsStore.createIndex('date', 'date', { unique: false });
          attachmentsStore.createIndex('name', 'name', { unique: false });
          attachmentsStore.createIndex('size', 'size', { unique: false });
          attachmentsStore.createIndex('fromRole', 'fromRole', { unique: false });
          attachmentsStore.createIndex('mimeType', 'mimeType', { unique: false });
          attachmentsStore.createIndex('chatId', 'chatId', { unique: false });
          attachmentsStore.createIndex('chatTitle', 'chatTitle', { unique: false });

          const chatsStateStore = this.db.createObjectStore(this.DB_CHATS_STATE_STORE, { keyPath: 'id' });
          chatsStateStore.createIndex('lastUpdateDate', 'lastUpdateDate', { unique: false });

          this.db.createObjectStore(this.DB_FILES_STORE, { keyPath: 'id' });
        }
      };
    });
  }

  private async get<T>(store: string, key: string | number): Promise<T> {
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([store], 'readonly');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.get(key);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = (event) => {
        reject(event);
      };
    });
  }

  private async getAll<T>(store: string, order: IDBCursorDirection, index?: string, query?: IDBKeyRange): Promise<T[]> {
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([store], 'readonly');
      const objectStore = transaction.objectStore(store);
      const request = index ? objectStore.index(index).openCursor(query, order) : objectStore.openCursor(query, order);
      const results: T[] = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = (event) => {
        reject(event);
      };
    });
  }

  private async update<T>(store: string, data: T) {
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.put(data);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = (event) => {
        reject(event);
      };
    });
  }

  private async delete(store: string, key: string | number) {
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.delete(key);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = (event) => {
        reject(event);
      };
    });
  }

  public async getAttachments(order: IDBCursorDirection, fromRole?: 'user' | 'assistant'): Promise<TAttachment[]> {
    if (!fromRole) {
      return this.getAll<TAttachment>(this.DB_ATTACHMENTS_STORE, order);
    }
    return this.getAll<TAttachment>(this.DB_ATTACHMENTS_STORE, order, 'fromRole', IDBKeyRange.only(fromRole));
  }

  public async updateAttachment(data: TAttachment) {
    return this.update<TAttachment>(this.DB_ATTACHMENTS_STORE, data);
  }

  public async deleteAttachment(id: string) {
    return this.delete(this.DB_ATTACHMENTS_STORE, id);
  }

  public async getChatState(id: string): Promise<TChatState> {
    return this.get<TChatState>(this.DB_CHATS_STATE_STORE, id);
  }

  public async updateChatState(data: TChatState) {
    return this.update<TChatState>(this.DB_CHATS_STATE_STORE, data);
  }

  public async getFile(id: string): Promise<TFile> {
    return this.get<TFile>(this.DB_FILES_STORE, id);
  }

  public async updateFile(data: TFile) {
    return this.update<TFile>(this.DB_FILES_STORE, data);
  }
}
