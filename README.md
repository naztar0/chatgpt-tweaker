# ChatGPT Tweaker

![Static Badge](https://img.shields.io/badge/TypeScript-5.8-blue)
![Static Badge](https://img.shields.io/badge/CRXJS-2.2.0-blue)
[![Static Badge](https://img.shields.io/chrome-web-store/v/phpmlpendadbdhafcmkpllfjilidmfgk)](https://chromewebstore.google.com/detail/chatgpt-tweaker/phpmlpendadbdhafcmkpllfjilidmfgk)
[![Static Badge](https://img.shields.io/amo/v/chatgpt-tweaker)](https://addons.mozilla.org/en-US/firefox/addon/chatgpt-tweaker/)

Diagnose ChatGPT’s interface and apply small compatibility fixes.

ChatGPT Tweaker is a browser extension that provides diagnostic and inspection utilities for the ChatGPT web interface (chatgpt.com). It helps advanced users analyze how the page behaves and explore additional interface states.

For certain diagnostic utilities, the extension can use the Debugger API. In this mode, Chrome displays its standard notification banner. This diagnostic mode is optional and can be enabled or disabled anytime in the extension’s settings.

The extension runs locally in your browser and does not send your data anywhere.

## Features

- Temporary chat in custom GPTs
- Regenerate messages in custom GPTs
- Edit messages with attached files
- View internal prompts for image generation
- Display a list of all user files

## Transparency and scope

- Works only on https://chatgpt.com/
- Does not bypass account limits or automate actions on your behalf
- May break after site updates
- Not affiliated with OpenAI

## Screenshots

![Promo](https://github.com/user-attachments/assets/35554209-f1aa-4efd-aa5a-c771c97ea4e5)
![Promo](https://github.com/user-attachments/assets/d995c50f-6b2b-4995-a83d-f119bea75bab)
![Promo](https://github.com/user-attachments/assets/21bdc230-ad8c-4c11-a602-0011e781fc35)

### Extension popup

![Popup](https://github.com/user-attachments/assets/48374a94-390b-49eb-af75-b58797a1ef2e)

## Installation (local build)

### Chromium (Chrome, Edge, Brave)

1) Build the extension.
2) Open `chrome://extensions`.
3) Enable Developer mode.
4) Click "Load unpacked" and select the `dist` folder.

### Firefox

1) Build the extension.
2) Open `about:debugging#/runtime/this-firefox`.
3) Click "Load Temporary Add-on…" and select the `firefox.zip` archive.

## Build

Builds output both the `dist` folder and a zipped bundle (`chromium.zip` or `firefox.zip`).

```bash
npm install
npm run build:chrome
# or
npm run build:firefox
```

Requires [Node.js](https://nodejs.org/en/download/) 24+
and [npm](https://www.npmjs.com/get-npm) 11.3+.

## Development

```bash
npm run dev
```

Open http://localhost:5173 in a Chromium browser to view the Vite preview.

## Configuration

Environment variables are supported via `.env`:

- `VITE_SITE_URL` (default site URL for links)
- `VITE_SITE_LANGUAGES` (comma-separated language list, optional)
- `VITE_FIREFOX` (truthy to enable Firefox-specific behaviors)
- `MOZ_ID` (optional Firefox extension ID for packaging)

See `.env.example` for defaults.

## Permissions

- `storage` for extension settings
- `debugger` for optional diagnostic utilities
- `webNavigation` for detecting navigation changes
- Host permissions for `https://chatgpt.com/*` and assets on `https://*.oaistatic.com/*`
