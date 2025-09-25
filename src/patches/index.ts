/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

export const patches: Record<string, Patch[]> = {
  chatMessagesActions: [
    // enable refresh button for gizmos (custom GPTs and projects)
    {
      re: /(=![$\w]+\.some\([$\w]+=>[$\w]+\.getAudioAssetPointers\([$\w]+\)\.length>0\))&&![$\w]+&&![$\w]+/,
      to: '$1',
    },
    // enable refresh button for messages with photo
    {
      re: /(return )[$\w]+(\?[$\w]+\.jsx\([$\w]+,\{messages:[$\w]+,onModelSelect:[$\w]+}\))/,
      to: '$1false$2',
    },
    // enable edit button for messages with research
    {
      re: /(=)\([$\w]+=\([$\w]+=[$\w]+==null\?void 0:[$\w]+\.metadata\)==null\?void 0:[$\w]+\.system_hints\)==null\?void 0:[$\w]+\.includes\([$\w]+\.Research\)/,
      to: '$1false',
    },
    // enable edit button for messages with photo
    {
      re: /(=)[$\w]+\.some\([$\w]+=>[$\w]+\.content\.content_type===[$\w]+\.MultimodalText\)/,
      to: '$1false',
    },

    // LEGACY enable edit button for messages with research
    {
      re: /(=)[$\w]+\?\.metadata\?\.system_hints\?\.includes\([$\w]+\.Research\)/,
      to: '$1false',
    },
  ],
};
