/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

interface DebuggerEventParams {
  requestId: number;
  sessionId: string;
  request: {
    url: string;
    headers: Record<string, string>;
  };
  responseHeaders?: Record<string, string>;
  responseStatusCode: number;
}

interface DebuggerResponseBody {
  body: string;
  base64Encoded: boolean;
}
