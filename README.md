# Quick Notes

**English** | [한국어](README.ko.md)

Quick Notes is a Chrome extension that adds a floating note to ChatGPT, so you can jot down ideas without leaving the conversation. It displays one shared note across your open ChatGPT tabs.

## Features

- Write in a floating note at the bottom-right of `https://chatgpt.com`.
- Automatically save your note locally and reflect changes across ChatGPT tabs.
- Collapse the note or adjust its width and height.
- Press `Alt+N` to focus the note or return to the previously focused element.
- Follow your system's light or dark color scheme.

**Display requirement:** The note and shortcut are hidden when the viewport is narrower than 1536 CSS pixels. Browser zoom affects the viewport width measured in CSS pixels. The interface labels and placeholder are currently in Korean.

## Installation and updates

Chrome 116 or later is required.

For development, build the extension using the steps below, open `chrome://extensions`, enable **Developer mode**, and load the `dist/` folder using **Load unpacked**. Refresh any open ChatGPT tabs.

To update an existing unpacked installation, copy the contents of the new `dist/` into the same directory used for the existing installation, then reload the extension. Removing the extension may delete its stored note; loading from a different directory can create a separate installation that does not share the existing note.

## Using the note

- Click the text area to edit your note. Changes are saved locally and reflected in other ChatGPT tabs.
- Use `−` to collapse the note. Click the icon or press `Alt+N` to expand it. The collapsed state is specific to the current tab and resets on reload.
- Use `↔` to switch between 260px and 400px widths, and `↕` to switch between heights of 45% and 90% of the viewport. Width and height settings are saved independently.
- Press `Alt+N` to focus the note and move the cursor to the end. Press it again from the note to return to the previous focus. The shortcut is ignored during IME composition.
- Depending on ChatGPT's layout and browser zoom, the note may overlap page content even on wide screens.

## Privacy

Notes and size settings are stored in `chrome.storage.local`. The extension does not send them to an external server or provide cloud sync, and it does not collect or store ChatGPT conversations. The note is not separately encrypted by the extension; avoid entering passwords, recovery codes, or other sensitive information.

Changes made simultaneously in multiple tabs are not merged and may overwrite one another. See the [Privacy Policy](PRIVACY.md) for details.

## Development

Install Node.js and npm, then run:

```sh
npm ci
npm run build
```

The build type-checks the source and creates the unpacked extension in `dist/`, which is excluded from Git. Rebuild after changing the source.

- `manifest.json`: Manifest V3 configuration and extension permissions.
- `src/`: TypeScript sources for the floating note and shared logic.
- `note.html`, `note.css`: Note interface and styles.
- `scripts/build.mjs`: Builds the extension into `dist/`.
- `store-assets/icon-128.png`: Extension and store icon.

## Manual checks

1. On ChatGPT, check text entry, multiline text, copy and paste, undo, and IME composition.
2. Check focus navigation with the mouse and `Alt+N`, including restoring the previous focus.
3. Change the note size and reload; verify that settings persist. Resize the viewport below and above 1536 CSS pixels.
4. Edit the note in two ChatGPT tabs and check persistence after reloading and restarting the browser. Verify that the note does not appear on other sites.
