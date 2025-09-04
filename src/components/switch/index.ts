/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import { html } from 'uhtml';
import './index.css';

interface IProps {
  label: string;
  value: boolean;
  callback: (e: InputEvent) => void;
}

export const Switch = (props: IProps) => html`
  <div class="switch">
    <input type="checkbox" .checked=${props.value} onchange=${props.callback} />
    <label />
    ${props.label}
  </div>
`;
