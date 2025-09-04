/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html } from 'uhtml';
import './index.css';

export const Loader = ({ className = '' }: { className: string }) => {
  className = `loader lds-spinner ${className}`;
  return html`
    <div class=${className}>
      <div/><div/><div/><div/><div/><div/><div/><div/><div/><div/><div/><div/>
    </div>
  `;
};
