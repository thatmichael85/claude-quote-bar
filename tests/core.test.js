import { describe, it, expect } from "vitest";
import "../src/core.js";

const QB = globalThis.QuoteBar;

describe("formatQuote", () => {
  it("001-R5: prefixes every line with > ", () => {
    expect(QB.formatQuote("a\nb")).toBe("> a\n> b");
  });
  it("001-R5: a blank line inside the selection becomes >", () => {
    expect(QB.formatQuote("a\n\nb")).toBe("> a\n>\n> b");
  });
  it("001-R5: trims leading/trailing blank lines and trailing spaces", () => {
    expect(QB.formatQuote("\n  \na  \n\n")).toBe("> a");
  });
  it("001-R5: collapses runs of 3+ newlines to one blank line", () => {
    expect(QB.formatQuote("a\n\n\n\nb")).toBe("> a\n>\n> b");
  });
  it("001-R5: normalises non-breaking spaces and CRLF", () => {
    expect(QB.formatQuote("a b\r\nc")).toBe("> a b\n> c");
  });
  it("RF1: a triple-click selection's trailing newline leaves no stray >", () => {
    expect(QB.formatQuote("Para text.\n")).toBe("> Para text.");
  });
  it("RF3: quoting a quote nests it", () => {
    expect(QB.formatQuote("> old")).toBe("> > old");
  });
  it("001-R5: keeps leading indentation of code lines", () => {
    expect(QB.formatQuote("if (x) {\n  y();\n}")).toBe("> if (x) {\n>   y();\n> }");
  });
});

describe("buildBlock and presets", () => {
  it("001-R5: Reply leaves the cursor on the line after a blank line", () => {
    expect(QB.buildBlock("reply", "x")).toBe("> x\n\n");
  });
  it("001-R5: Disagree keeps its trailing space so the reason follows 'because '", () => {
    expect(QB.buildBlock("disagree", "x")).toBe("> x\n\nI disagree with this because ");
  });
  it("001-R5: every action's preset text", () => {
    const texts = Object.fromEntries(Object.entries(QB.PRESETS).map(([k, v]) => [k, v.text]));
    expect(texts).toEqual({
      reply: "",
      explain: "Explain this in simpler terms.",
      eli5: "ELI5",
      accept: "I accept this.",
      reject: "I reject this.",
      disagree: "I disagree with this because ",
    });
  });
  it("001-R4: grouped order and keys", () => {
    expect(QB.MENU_GROUPS).toEqual([["reply"], ["explain", "eli5"], ["accept", "reject", "disagree"]]);
    expect(Object.values(QB.PRESETS).map((p) => p.key).join("")).toBe("re5axd");
  });
});

describe("insertionText", () => {
  it("001-R7: an empty (whitespace-only) draft is replaced", () => {
    expect(QB.insertionText("  \n", "B")).toEqual({ replaceAll: true, text: "B" });
  });
  it("001-R7: an existing draft gets the block after one blank line", () => {
    expect(QB.insertionText("hi", "B")).toEqual({ replaceAll: false, text: "\n\nB" });
  });
  it("001-R7: a draft already ending in a newline gets only the missing newline", () => {
    expect(QB.insertionText("hi\n", "B")).toEqual({ replaceAll: false, text: "\nB" });
  });
  it("001-R7: a draft ending in a blank line gets no extra newline", () => {
    expect(QB.insertionText("hi\n \n", "B")).toEqual({ replaceAll: false, text: "B" });
  });
});

describe("keyToCommand", () => {
  it("001-R9: each key maps to its action, case-insensitive", () => {
    expect(QB.keyToCommand({ key: "r" })).toBe("reply");
    expect(QB.keyToCommand({ key: "E" })).toBe("explain");
    expect(QB.keyToCommand({ key: "5" })).toBe("eli5");
    expect(QB.keyToCommand({ key: "a" })).toBe("accept");
    expect(QB.keyToCommand({ key: "X" })).toBe("reject");
    expect(QB.keyToCommand({ key: "d" })).toBe("disagree");
  });
  it("001-R9: Escape closes", () => {
    expect(QB.keyToCommand({ key: "Escape" })).toBe("close");
  });
  it("001-R9/RF5: modifier keys, IME composition and other keys do nothing", () => {
    expect(QB.keyToCommand({ key: "c", metaKey: true })).toBe(null);
    expect(QB.keyToCommand({ key: "a", ctrlKey: true })).toBe(null);
    expect(QB.keyToCommand({ key: "a", altKey: true })).toBe(null);
    expect(QB.keyToCommand({ key: "a", isComposing: true })).toBe(null);
    expect(QB.keyToCommand({ key: "q" })).toBe(null);
  });
});

describe("isDarkColor", () => {
  it("001-R15: dark and light backgrounds are told apart", () => {
    expect(QB.isDarkColor("rgb(20, 20, 20)")).toBe(true);
    expect(QB.isDarkColor("rgb(250, 249, 245)")).toBe(false);
  });
  it("001-R15: a transparent background counts as light", () => {
    expect(QB.isDarkColor("rgba(0, 0, 0, 0)")).toBe(false);
  });
});
