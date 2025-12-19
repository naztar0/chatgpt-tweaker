/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export class Attachment {
  public id: string;
  public date: Date;
  public name: string;
  public size: number;
  public fromRole: 'user' | 'assistant';
  public mimeType: string;
  public chatId: string;
  public chatTitle: string;
  public chatType: 'conversation' | 'gizmo';
  public chatNodeId?: string;
  public chatNodeIndex?: number;
  public cachedUrl?: string;

  constructor(attachment: TAttachment) {
    const obj = this.deserialize({ ...attachment });
    this.id = obj.id;
    this.date = obj.date;
    this.name = obj.name;
    this.size = obj.size;
    this.fromRole = obj.fromRole;
    this.mimeType = obj.mimeType;
    this.chatId = obj.chatId;
    this.chatTitle = obj.chatTitle;
    this.chatType = obj.chatType;
    this.chatNodeId = obj.chatNodeId;
    this.chatNodeIndex = obj.chatNodeIndex;
  }

  private deserialize(obj: TAttachment) {
    obj.date = new Date(obj.date);
    return obj;
  }

  public object(): TAttachment {
    return {
      id: this.id,
      date: this.date,
      name: this.name,
      size: this.size,
      fromRole: this.fromRole,
      mimeType: this.mimeType,
      chatId: this.chatId,
      chatTitle: this.chatTitle,
      chatType: this.chatType,
      chatNodeId: this.chatNodeId,
      chatNodeIndex: this.chatNodeIndex,
    };
  }
}

export class File {
  public id: string;
  public blob: Blob;
  public cachedUrl?: string;

  constructor(file: TFile) {
    this.id = file.id;
    this.blob = file.blob;
    this.cachedUrl = file.cachedUrl;
  }

  public object(): TFile {
    return {
      id: this.id,
      blob: this.blob,
      cachedUrl: this.cachedUrl,
    };
  }

  public getBlobUrl() {
    if (!this.cachedUrl) {
      this.cachedUrl = URL.createObjectURL(this.blob);
    }
    return this.cachedUrl;
  }
}
