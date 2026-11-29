"use strict";
// Pure placement maths for the menu (001-R10, 001-R11). Rects are viewport (client) coordinates.
(() => {
  const QB = (globalThis.QuoteBar ??= {});
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

  // Horizontal bounds come from the viewport only; vertical bounds also from the visible conversation,
  // so the menu never covers the page header or the message box.
  QB.visibleArea = ({ viewport, conversationRect, margin = 8 }) => ({
    left: viewport.x + margin,
    right: viewport.x + viewport.width - margin,
    top: Math.max(viewport.y, conversationRect.top) + margin,
    bottom: Math.min(viewport.y + viewport.height, conversationRect.bottom) - margin,
  });

  QB.computePlacement = ({ rects, menuSize, area, preferred = "below", gap = 10 }) => {
    const visible = Array.from(rects).filter((r) => r.width > 0 && r.bottom > area.top && r.top < area.bottom);
    if (!visible.length || area.bottom <= area.top) return null;
    const first = visible[0];
    const last = visible[visible.length - 1];
    const { width: w, height: h } = menuSize;

    const tryAbove = () => (first.top - h - gap >= area.top ? { side: "above", top: first.top - h - gap, anchor: first } : null);
    const tryBelow = () => (last.bottom + gap + h <= area.bottom ? { side: "below", top: last.bottom + gap, anchor: last } : null);
    const order = preferred === "below" ? [tryBelow, tryAbove] : [tryAbove, tryBelow];
    const pinned =
      preferred === "below" ? { side: "pinned", top: area.bottom - h, anchor: last } : { side: "pinned", top: area.top, anchor: first };
    const pick = order[0]() || order[1]() || pinned;

    const top = clamp(pick.top, area.top, Math.max(area.top, area.bottom - h));
    const centre = pick.anchor.left + pick.anchor.width / 2;
    const left = clamp(centre - w / 2, area.left, Math.max(area.left, area.right - w));
    const caretX = clamp(centre - left, 14, Math.max(14, w - 14));
    return { side: pick.side, top, left, caretX };
  };
})();
