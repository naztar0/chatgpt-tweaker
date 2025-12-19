/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

interface TAttachment {
  id: string;
  date: Date;
  name: string;
  size: number;
  fromRole: 'user' | 'assistant';
  mimeType: string;
  chatId: string;
  chatTitle: string;
  chatType: 'conversation' | 'gizmo';
  chatNodeId?: string;
  chatNodeIndex?: number;
}
