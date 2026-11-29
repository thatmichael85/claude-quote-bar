"use strict";
// Wiring: watches selections on claude.ai/code session pages, places the menu and runs actions.
(() => {
  const QB = (globalThis.QuoteBar ??= {});
  const NOTE = "Couldn't find the message box. Quote copied to clipboard.";

  let teardown = null;

  QB.start = (win = window) => {
    if (teardown) teardown();
    const doc = win.document;
    const listeners = [];
    const on = (target, type, fn, opts) => {
      if (!target) return;
      target.addEventListener(type, fn, opts);
      listeners.push(() => target.removeEventListener(type, fn, opts));
    };

    let selectedText = "";
    let selectedConv = null;
    const menu = QB.createMenu({ onAction: (id) => run(id) });

    const isEditable = (el) =>
      !!el &&
      (el.isContentEditable ||
        !!el.closest?.('[contenteditable]:not([contenteditable="false"])') ||
        el instanceof win.HTMLTextAreaElement ||
        el instanceof win.HTMLInputElement);

    // 001-R1, R2, R3: the current selection, if the menu should be offered for it.
    function qualifyingSelection() {
      if (!QB.isSessionUrl(win.location.href)) return null;
      const sel = doc.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
      const text = sel.toString();
      if (!text.trim()) return null;
      const range = sel.getRangeAt(0);
      const { startContainer: a, endContainer: b } = range;
      if (!a.isConnected || !b.isConnected) return null;
      const conv = QB.conversationFor(a); // main conversation or side chat (001-R18)
      if (!conv) return null;
      // A triple-click on the last paragraph ends at offset 0 of the block after the message list;
      // anything else that leaves this list (another pane, the sidebar) doesn't count.
      if (!conv.contains(b) && (range.endOffset !== 0 || QB.conversationFor(b))) return null;
      if (QB.isInComposer(a) || QB.isInComposer(b)) return null;
      return { range, text, conv };
    }

    function viewport() {
      const vv = win.visualViewport;
      return vv
        ? { x: vv.offsetLeft, y: vv.offsetTop, width: vv.width, height: vv.height }
        : { x: 0, y: 0, width: doc.documentElement.clientWidth || win.innerWidth, height: win.innerHeight };
    }

    // 001-R10, R11
    function place() {
      try {
        const q = qualifyingSelection();
        if (!q) return menu.hide();
        selectedText = q.text;
        selectedConv = q.conv;
        const area = QB.visibleArea({ viewport: viewport(), conversationRect: q.conv.getBoundingClientRect() });
        const maxWidth = Math.max(120, area.right - area.left);
        const menuSize = menu.measure(maxWidth);
        const p = QB.computePlacement({ rects: q.range.getClientRects(), menuSize, area });
        if (!p) return menu.hide();
        menu.show({ ...p, maxWidth, dark: QB.isDarkColor(win.getComputedStyle(doc.body).backgroundColor) });
      } catch {
        menu.hide(); // RF4: a selection torn out by a re-render must never break the page
      }
    }
    const placeSoon = () => win.setTimeout(place, 0);

    // 001-R5..R8, R14
    let busy = false;
    async function run(id) {
      if (busy) return; // a quick double click must not insert twice
      busy = true;
      menu.hide();
      try {
        await insertOrCopy(id);
      } finally {
        busy = false;
      }
    }

    async function insertOrCopy(id) {
      const block = QB.buildBlock(id, selectedText);
      const box = selectedConv?.isConnected ? QB.composerFor(selectedConv) : null;
      let ok = false;
      if (box) {
        try {
          ok = await QB.insertAtEnd(box, block);
        } catch {
          ok = false;
        }
      }
      if (ok) return; // the page selection is now the caret in the message box (001-R6)
      win.navigator.clipboard?.writeText(block).catch(() => {});
      menu.note(NOTE);
    }

    const fromMenu = (e) => e.composedPath?.().includes(menu.host);

    on(doc, "mouseup", (e) => { if (!fromMenu(e)) placeSoon(); });
    on(doc, "touchend", (e) => { if (!fromMenu(e)) placeSoon(); });
    on(doc, "keyup", (e) => { if (e.shiftKey || String(e.key).startsWith("Arrow")) placeSoon(); });
    // While the clipboard note is up, only its own timer dismisses it (001-R14).
    on(doc, "selectionchange", () => { if (menu.isOpen() && !menu.isNoting() && !qualifyingSelection()) menu.hide(); });
    const follow = () => { if (!menu.isNoting() && (menu.isOpen() || qualifyingSelection())) place(); };
    on(doc, "scroll", follow, { capture: true, passive: true });
    on(win, "resize", follow);
    on(win.visualViewport, "resize", follow);
    on(win.visualViewport, "scroll", follow);

    // 001-R9
    on(
      win,
      "keydown",
      (e) => {
        if (!menu.isOpen() || isEditable(doc.activeElement)) return;
        const cmd = QB.keyToCommand(e);
        if (!cmd) return;
        e.preventDefault();
        e.stopPropagation();
        if (cmd === "close") {
          menu.hide();
          doc.getSelection()?.removeAllRanges();
          return;
        }
        menu.flash(cmd);
        run(cmd);
      },
      { capture: true },
    );

    teardown = () => {
      listeners.forEach((off) => off());
      menu.host.remove();
      teardown = null;
    };
    return { menu, place };
  };

  QB.stop = () => {
    if (teardown) teardown();
  };

  if (globalThis.chrome?.runtime?.id) QB._ctl = QB.start(window);
})();
