# Web Editor

[![Deploy](https://github.com/hermes98761234/web-editor/actions/workflows/deploy.yml/badge.svg)](https://github.com/hermes98761234/web-editor/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)

A text editor with tabs that runs in your browser. It looks and works like gedit. You do not log in, and the editor does not upload your text.

**[Open the editor](https://hermes98761234.github.io/web-editor/)**

![The AI assistant corrects two sentences and adds a Ukrainian translation below them](docs/screenshots/ai-assistant.png)

## Features

- **Tabs.** Open many documents at the same time.
- **Autosave.** The browser saves your tabs in IndexedDB.
- **Local files.** Open a file from your computer and save it again.
- **Text tools.** Sort, join, duplicate and comment lines. Change the case of text.
- **Find and replace.** Search the text and go to a line number.
- **Encryption.** Protect a tab with a password (Web Crypto, AES-GCM and PBKDF2).
- **Workspace links.** Export all tabs as a `data:` URI. Import the URI to get the tabs again.
- **Appearance and language.** Select a light, dark or automatic theme. Select English or Ukrainian.
- **AI assistant.** Ask for a change in your own words. The model runs on your computer.

## Screenshots

| Text tools | Find and replace, light theme |
|---|---|
| ![The Edit menu shows the commands that change case](docs/screenshots/text-tools.png) | ![The Find and Replace window selects a word](docs/screenshots/find-light.png) |

## AI assistant

Select **Tools → AI Assistant**. The assistant can change text, tabs and settings.

It uses the [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) that is built into Chrome (Gemini Nano). It costs nothing, and your text stays on your computer. Chrome downloads the model before the first use.

You need desktop Chrome 148 or later and 22 GB of free disk space. You also need more than 4 GB of VRAM or at least 16 GB of RAM.

- The assistant asks before it edits. You can change this in its settings.
- You can undo the changes of a reply until you reload the page.
- The chat keeps its history. You can compact a long chat to free memory.
- Commands: `/fix`, `/summarize`, `/translate [code]`, `/compact`, `/clear`.
- Translation uses the Translator API that is built into Chrome.

The model is small and can make mistakes. Read each change before you apply it.

## Keyboard shortcuts

On macOS, you can use `⌘` in place of `Ctrl`.

| Action | Keys |
|---|---|
| New tab / close tab | `Alt+N` / `Alt+W` |
| Open / save / save as | `Ctrl+O` / `Ctrl+S` / `Ctrl+Shift+S` |
| Export / import the workspace | `Ctrl+E` / `Ctrl+I` |
| Undo / redo | `Ctrl+Z` / `Ctrl+Y` |
| Find and replace | `Ctrl+F` |
| Go to a line | `Ctrl+G` |
| Duplicate / delete a line | `Ctrl+Shift+D` / `Ctrl+Shift+K` |
| Move a line up / down | `Ctrl+Shift+↑` / `Ctrl+Shift+↓` |
| Comment a line | `Ctrl+/` |
| Preferences | `Ctrl+P` |

The **Edit** menu shows the other shortcuts.

## Development

You need Node.js 22.18 or later.

```bash
npm install
npm run dev     # http://localhost:5173/web-editor/
npm test
npm run build   # output in dist/
```

The code has four layers: `src/domain`, `src/application`, `src/infrastructure` and `src/ui`. [AGENTS.md](AGENTS.md) describes them.

Each push to `main` publishes the site to GitHub Pages.

## License

MIT
