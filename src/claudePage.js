"use strict";
// The ONLY file that knows how claude.ai/code pages are built (001-R17).
// Hooks were read from the live page on 2026-11-29; see spec 001, "Answers".
(() => {
  const QB = (globalThis.QuoteBar ??= {});

  const SESSION_URL = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+(?:[/?#]|$)/;
  const CONVERSATION = '[data-testid="epitaxy-virtual-transcript"]';
  const COMPOSERS = ['[data-testid="code-prompt-input"]', '[data-message-box][contenteditable="true"]'];

  QB.isSessionUrl = (href) => SESSION_URL.test(String(href));

  QB.findConversation = (doc) => doc.querySelector(CONVERSATION);

  QB.findComposer = (doc) => {
    for (const sel of COMPOSERS) {
      const el = doc.querySelector(sel);
      if (el) return el;
    }
    return null;
  };

  const elementOf = (node) => (node?.nodeType === 1 ? node : node?.parentElement) ?? null;

  // 001-R18: the message list (main conversation or side chat) a node is in.
  QB.conversationFor = (node) => elementOf(node)?.closest(CONVERSATION) ?? null;

  QB.isInComposer = (node) => !!elementOf(node)?.closest(COMPOSERS.join(","));

  // 001-D9: the message box of the same pane — the nearest ancestor of the message list that holds a
  // message box, stopping before an ancestor that also holds another pane's message list.
  QB.composerFor = (conv) => {
    for (let a = conv?.parentElement; a; a = a.parentElement) {
      const others = Array.from(a.querySelectorAll(CONVERSATION)).some((c) => c !== conv && !conv.contains(c));
      if (others) return null;
      for (const sel of COMPOSERS) {
        const box = Array.from(a.querySelectorAll(sel)).find((b) => !conv.contains(b));
        if (box) return box;
      }
    }
    return null;
  };

  const isTextarea = (el) => el instanceof HTMLTextAreaElement;

  // One line per editor paragraph (ProseMirror keeps a <p> per line; an empty one holds a <br>).
  QB.readComposerText = (el) => {
    if (isTextarea(el)) return el.value;
    const kids = Array.from(el.children);
    if (kids.length && kids.every((k) => k.tagName === "P")) return kids.map((p) => p.textContent).join("\n");
    return el.innerText ?? el.textContent ?? "";
  };

  const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // Keep runs of spaces (code indentation) from collapsing when the editor parses the HTML.
  const keepSpaces = (s) => s.replace(/ {2}/g, "  ").replace(/^ /, " ");
  const toParagraphs = (text) => text.split("\n").map((l) => `<p>${keepSpaces(escapeHtml(l))}</p>`).join("");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const nextTask = () => new Promise((r) => setTimeout(r, 0));

  function placeCaret(el, selectAll) {
    const range = document.createRange();
    if (selectAll) {
      range.selectNodeContents(el);
    } else {
      range.selectNodeContents(el.lastElementChild || el);
      range.collapse(false);
    }
    const sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function paste(el, text) {
    const dt = new DataTransfer();
    dt.setData("text/plain", text);
    dt.setData("text/html", toParagraphs(text));
    const ev = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  }

  // Adds `block` after the current draft the way typing would (001-R7, 001-R13), leaving the caret
  // at the end (001-R6). Resolves true when the editor now ends with the block.
  QB.insertAtEnd = async (el, block) => {
    const { replaceAll, text } = QB.insertionText(QB.readComposerText(el), block);
    const landed = () => norm(QB.readComposerText(el)).endsWith(norm(block));

    if (isTextarea(el)) {
      const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      setValue.call(el, replaceAll ? text : el.value + text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      return landed();
    }

    el.focus();
    placeCaret(el, replaceAll);
    await nextTask(); // let the editor pick up the new selection before it handles the paste
    // If the editor took the paste, trust it even when it reshaped the text: falling back now would
    // insert the quote a second time.
    if (paste(el, text) || landed()) return true;

    try {
      document.execCommand?.("insertText", false, text);
    } catch {
      /* not supported here */
    }
    return landed();
  };
})();
