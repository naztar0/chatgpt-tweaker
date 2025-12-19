/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { render, html } from 'uhtml';

export const makeElement = <T extends Element>(hole: ReturnType<typeof html>) => {
  const t = document.createElement('template');
  render(t.content, () => hole);
  return t.content.firstElementChild as T;
};
