"use strict";
// Pure logic: presets, quote formatting, draft joining, key mapping, theme detection (spec 001).
(() => {
  const QB = (globalThis.QuoteBar ??= {});

  // Insertion order is the key order R E 5 A X D (001-R4, 001-R9).
  QB.PRESETS = {
    reply: { label: "Reply", key: "r", glyph: "↩", text: "" },
    explain: { label: "Explain", key: "e", glyph: "?", text: "Explain this in simpler terms." },
    eli5: { label: "ELI5", key: "5", glyph: "5", text: "ELI5" },
    accept: { label: "Accept", key: "a", glyph: "✓", text: "I accept this." },
    reject: { label: "Reject", key: "x", glyph: "✕", text: "I reject this." },
    disagree: { label: "Disagree", key: "d", glyph: "≠", text: "I disagree with this because " },
  };

  QB.MENU_GROUPS = [["reply"], ["explain", "eli5"], ["accept", "reject", "disagree"]];

  // 001-R5: Markdown quote of the selected text.
  QB.formatQuote = (text) => {
    const lines = String(text)
      .replace(/\r\n?/g, "\n")
      .replace(/ /g, " ")
      .split("\n")
      .map((l) => l.replace(/\s+$/, ""));
    while (lines.length && lines[0] === "") lines.shift();
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    const out = [];
    for (const l of lines) {
      if (l === "" && out[out.length - 1] === "") continue; // collapse blank runs
      out.push(l);
    }
    return out.map((l) => (l === "" ? ">" : "> " + l)).join("\n");
  };

  QB.buildBlock = (actionId, selectedText) =>
    QB.formatQuote(selectedText) + "\n\n" + QB.PRESETS[actionId].text;

  // 001-R7: what to add at the end of the existing draft (never removes the draft).
  QB.insertionText = (existing, block) => {
    if (!String(existing).trim()) return { replaceAll: true, text: block };
    const tail = /\s*$/.exec(existing)[0];
    const newlines = (tail.match(/\n/g) || []).length;
    return { replaceAll: false, text: "\n".repeat(Math.max(0, 2 - newlines)) + block };
  };

  // 001-R9
  QB.keyToCommand = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return null;
    if (e.key === "Escape") return "close";
    const k = String(e.key).toLowerCase();
    for (const [id, p] of Object.entries(QB.PRESETS)) if (p.key === k) return id;
    return null;
  };

  // 001-R15: relative luminance of a computed CSS colour; transparent counts as light.
  QB.isDarkColor = (css) => {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec(String(css));
    if (!m) return false;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return false;
    const lin = (v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(m[1]) + 0.7152 * lin(m[2]) + 0.0722 * lin(m[3]) < 0.4;
  };
})();
