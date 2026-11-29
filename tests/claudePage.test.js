import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import "../src/core.js";
import "../src/claudePage.js";

const QB = globalThis.QuoteBar;
const fixture = readFileSync(resolve(process.cwd(), "tests/fixtures/session.html"), "utf8");

// Minimal stand-ins for browser clipboard classes jsdom does not provide.
class FakeDataTransfer {
  constructor() { this.store = {}; }
  setData(type, v) { this.store[type] = v; }
  getData(type) { return this.store[type] ?? ""; }
}
class FakeClipboardEvent extends Event {
  constructor(type, init = {}) { super(type, init); this.clipboardData = init.clipboardData ?? null; }
}

// Emulates how a ProseMirror editor applies a pasted run of <p> elements at the end of the doc:
// the first pasted paragraph joins the paragraph the caret is in, the rest are appended.
function emulateEditorPaste(el) {
  const seen = [];
  el.addEventListener("paste", (e) => {
    const html = e.clipboardData.getData("text/html");
    seen.push({ html, plain: e.clipboardData.getData("text/plain") });
    e.preventDefault();
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const pasted = [...tmp.querySelectorAll("p")].map((p) => p.textContent);
    const last = el.lastElementChild;
    last.querySelector("br")?.remove();
    last.textContent += pasted[0];
    for (const t of pasted.slice(1)) {
      const p = document.createElement("p");
      p.textContent = t;
      el.appendChild(p);
    }
  });
  return seen;
}

beforeEach(() => {
  document.body.innerHTML = fixture;
  vi.stubGlobal("DataTransfer", FakeDataTransfer);
  vi.stubGlobal("ClipboardEvent", FakeClipboardEvent);
});
afterEach(() => vi.unstubAllGlobals());

describe("isSessionUrl", () => {
  it("001-R2: true only for claude.ai/code session pages", () => {
    expect(QB.isSessionUrl("https://claude.ai/code/session_01AkxUtp3xoC2uXgHJTfr71v")).toBe(true);
    expect(QB.isSessionUrl("https://claude.ai/code/session_01Abc?tab=files")).toBe(true);
    expect(QB.isSessionUrl("https://claude.ai/code/session_01Abc/")).toBe(true);
    expect(QB.isSessionUrl("https://claude.ai/code")).toBe(false);
    expect(QB.isSessionUrl("https://claude.ai/code/")).toBe(false);
    expect(QB.isSessionUrl("https://claude.ai/code/artifacts")).toBe(false);
    expect(QB.isSessionUrl("https://claude.ai/new")).toBe(false);
    expect(QB.isSessionUrl("https://claude.ai/chat/abc")).toBe(false);
    expect(QB.isSessionUrl("https://example.com/code/session_01Abc")).toBe(false);
    expect(QB.isSessionUrl("https://claude.ai.evil.com/code/session_01Abc")).toBe(false);
  });
});

describe("finding page parts", () => {
  it("001-R3: finds the conversation and the message box, which are separate", () => {
    const conv = QB.findConversation(document);
    const box = QB.findComposer(document);
    expect(conv?.getAttribute("data-testid")).toBe("epitaxy-virtual-transcript");
    expect(box?.getAttribute("data-testid")).toBe("code-prompt-input");
    expect(conv.contains(box)).toBe(false);
  });
  it("001-R14: returns null when the message box is gone", () => {
    document.querySelector('[data-testid="code-prompt-input"]').remove();
    expect(QB.findComposer(document)).toBe(null);
  });
});

describe("readComposerText", () => {
  it("001-R7: reads one line per editor paragraph", () => {
    const box = QB.findComposer(document);
    box.innerHTML = "<p>hi</p><p><br></p>";
    expect(QB.readComposerText(box)).toBe("hi\n");
  });
  it("001-R7: an empty editor reads as blank", () => {
    expect(QB.readComposerText(QB.findComposer(document)).trim()).toBe("");
  });
});

describe("insertAtEnd (rich editor)", () => {
  it("001-R7/R13: appends after an existing draft as one pasted paragraph per line", async () => {
    const box = QB.findComposer(document);
    box.innerHTML = "<p>hi</p>";
    const seen = emulateEditorPaste(box);
    const ok = await QB.insertAtEnd(box, "> x\n\n");
    expect(ok).toBe(true);
    expect(seen).toEqual([{ html: "<p></p><p></p><p>&gt; x</p><p></p><p></p>", plain: "\n\n> x\n\n" }]);
    expect(QB.readComposerText(box)).toBe("hi\n\n> x\n\n");
  });
  it("001-R5: keeps code indentation and escapes markup", async () => {
    const box = QB.findComposer(document);
    const seen = emulateEditorPaste(box);
    await QB.insertAtEnd(box, ">   y(<a>);");
    expect(seen[0].html).toBe("<p>&gt;   y(&lt;a&gt;);</p>");
  });
  it("001-R13: puts the caret at the end of the editor before pasting", async () => {
    const box = QB.findComposer(document);
    box.innerHTML = "<p>one</p><p>two</p>";
    let caret = null;
    box.addEventListener("paste", () => {
      const s = document.getSelection();
      caret = { node: s.anchorNode, offset: s.anchorOffset, collapsed: s.isCollapsed };
    });
    await QB.insertAtEnd(box, "> x\n\n");
    expect(caret.collapsed).toBe(true);
    expect(box.lastElementChild.contains(caret.node) || caret.node === box.lastElementChild).toBe(true);
  });
  it("001-R14: returns false when the editor ignores the paste and no fallback works", async () => {
    const box = QB.findComposer(document);
    expect(await QB.insertAtEnd(box, "> x\n\n")).toBe(false);
  });
});

describe("insertAtEnd (textarea)", () => {
  it("001-R7/R13: appends to a textarea value and fires input", async () => {
    document.body.insertAdjacentHTML("beforeend", '<textarea id="t">hi</textarea>');
    const t = document.getElementById("t");
    const onInput = vi.fn();
    t.addEventListener("input", onInput);
    expect(await QB.insertAtEnd(t, "> x\n\n")).toBe(true);
    expect(t.value).toBe("hi\n\n> x\n\n");
    expect(onInput).toHaveBeenCalled();
    expect(t.selectionStart).toBe(t.value.length);
  });
});
