/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { DB } from '@/services/db';

export const connectDB = async (db?: DB) => {
  if (!db) {
    db = new DB();
    await db.init();
  }
  return db;
};

export const proxyDbRequest =
  async <M extends keyof DB>(method: M, args: Parameters<DB[M]>): Promise<Awaited<ReturnType<DB[M]>>> => {
  const db = await connectDB();
  // @ts-ignore
  return db[method](...args);
};
