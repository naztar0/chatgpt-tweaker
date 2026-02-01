/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

/* eslint-disable max-len */
export const patches: Patch[] = [
  // enable regenerate button for gizmos (only custom GPTs)
  {
    re: /(\.jsx\([$\w]+,\{[$\w:,.]+showRegenerateButton:)[$\w]+/,
    to: '$1true',
  },
  // enable edit button for messages with research
  {
    re: /(=)\([$\w]+=\([$\w]+=[$\w]+==null\?void 0:[$\w]+\.metadata\)==null\?void 0:[$\w]+\.system_hints\)==null\?void 0:[$\w]+\.includes\([$\w]+\.Research\)/,
    to: '$1false',
  },
  // enable edit button for messages with agents
  {
    re: /(=)\([$\w]+=\([$\w]+=[$\w]+==null\?void 0:[$\w]+\.metadata\)==null\?void 0:[$\w]+\.system_hints\)==null\?void 0:[$\w]+\.includes\([$\w]+\.Agent\)/,
    to: '$1false',
  },
  // enable edit button for messages with photo
  {
    re: /(function [$\w]+\([$\w]+\)\{return )[$\w]+\.content\.content_type===[$\w]+\.MultimodalText/,
    to: '$1false',
  },
];
