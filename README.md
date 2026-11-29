# Claude Quote Bar

A personal Chrome extension for claude.ai chats and claude.ai/code. In a chat or session, highlight any text in the
conversation and a small menu appears. Pick an action and the text is quoted into the message box
with a preset line under it, cursor ready to type. Nothing is ever sent for you.

![Highlight a sentence, click Explain; highlight another, press A: both quotes land in the message box](docs/screenshots/demo.gif)

<sub>The real extension on a stand-in chat page (recorded with Playwright, since claude.ai itself needs a login).</sub>

| Action | Key | Text under the quote |
|---|---|---|
| Reply | R | *(nothing)* |
| Explain | E | Explain this in simpler terms. |
| ELI5 | 5 | ELI5 |
| Accept | A | I accept this. |
| Reject | X | I reject this. |
| Disagree | D | I disagree with this because … |

Esc closes the menu. Behaviour is defined in [`.llms/specs/001-quote-bar.md`](.llms/specs/001-quote-bar.md)
and [`.llms/specs/002-chat-pages.md`](.llms/specs/002-chat-pages.md).

## How it looks

**Highlight text and the menu appears.** It matches the page's theme.

| Light | Dark |
|---|---|
| ![Menu under a highlighted sentence, light theme](docs/screenshots/1-menu-light.png) | ![Menu under a highlighted sentence, dark theme](docs/screenshots/1-menu-dark.png) |

**Pick an action (here Disagree, key D).** The text is quoted into the message box with the preset
line under it, and the cursor waits at the end. Nothing is sent.

![Quote and "I disagree with this because" in the message box](docs/screenshots/2-inserted-dark.png)

**Near the message box, the menu moves above the text** so it never covers the box.

![Menu shown above a highlighted sentence near the message box](docs/screenshots/3-flips-above-dark.png)

## Install

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose this folder (`claude-quote-bar`).
3. Open or reload a claude.ai chat or claude.ai/code session.

After changing the code, click the reload icon on the extension's card, then reload the claude.ai tab.

The extension runs only on `https://claude.ai/*`, asks for no other permissions, and makes no
network requests.

## Develop

```bash
npm install
npm test
```

Everything that depends on how claude.ai's pages are built lives in `src/claudePage.js`. If a
claude.ai redesign breaks the menu, that is the file to fix.
