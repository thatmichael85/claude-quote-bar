# claude-quote-bar

A personal Chrome extension (Manifest V3, loaded unpacked) for Michael. On a claude.ai/code
session page, highlighting text in the conversation shows a small menu; each action quotes the
text into the message box with a preset line and leaves the cursor ready to type.

## Source of truth
- Behaviour is defined by the specs in `.llms/specs/`. Start with `001-quote-bar.md`.
- When unsure how something should behave, check the specs before guessing.
- Clickable UX mockup that 001 was agreed from: https://claude.ai/artifact/Cvu2LxUBxszAasVPYfTDNi

## Rules for this repo
- claude.ai's page structure is not a public API. Everything that depends on it (session-page URL
  check, finding the conversation area, finding the message box, inserting text) lives in ONE
  module, so a claude.ai redesign is a fix in one place (001-R17).
- The extension must never send a message, and must never send data anywhere (001-R8, 001-R16).
- Plain JavaScript, no build step for the extension itself. Dev-only tooling (tests) is fine.
- Tests name the requirement they verify, e.g. `it("001-R5: prefixes every line with > ")`.
