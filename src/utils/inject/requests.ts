/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

type RequestMethod = 'GET' | 'POST';

export async function sendGptApiRequest <T>(
  url: string, method: RequestMethod, authToken?: string, data?: any,
): Promise<{ data: T, status: number }> {
  if (!authToken) {
    throw new Error('No authentication token');
  }
  const res = await fetch(`https://chatgpt.com/backend-api${url}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(data),
  });
  data = await res.json();
  return { data, status: res.status };
}
