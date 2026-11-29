# Claude Quote Bar

A personal Chrome extension for claude.ai chats and claude.ai/code. In a chat or session, highlight any text in the
conversation and a small menu appears. Pick an action and the text is quoted into the message box
with a preset line under it, cursor ready to type. Nothing is ever sent for you.

| Action | Key | Text under the quote |
|---|---|---|
| Reply | R | *(nothing)* |
| Explain | E | Explain this in simpler terms. |
| ELI5 | 5 | ELI5 |
| Accept | A | I accept this. |
| Reject | X | I reject this. |
| Disagree | D | I disagree with this because … |

Esc closes the menu. Behaviour is defined in [`.llms/specs/001-quote-bar.md`](.llms/specs/001-quote-bar.md).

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
