import { describe, it, expect } from "vitest";
import "../src/placement.js";

const QB = globalThis.QuoteBar;
const area = { left: 8, right: 792, top: 108, bottom: 592 };
const menuSize = { width: 200, height: 180 };
const r = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const place = (rects, preferred = "above") => QB.computePlacement({ rects, menuSize, area, preferred, gap: 10 });

describe("computePlacement", () => {
  it("001-R10: above the selection when there is room", () => {
    expect(place([r(300, 400, 100, 20)])).toEqual({ side: "above", top: 210, left: 250, caretX: 100 });
  });
  it("001-R10: below when there is no room above", () => {
    expect(place([r(300, 150, 100, 20)])).toMatchObject({ side: "below", top: 180 });
  });
  it("001-R10: pinned to the top edge when neither side fits", () => {
    expect(place([r(300, 130, 100, 20), r(300, 560, 100, 20)])).toMatchObject({ side: "pinned", top: 108 });
  });
  it("001-R10: slides in from the right edge with the caret still on the text", () => {
    expect(place([r(760, 400, 30, 20)])).toMatchObject({ left: 592, caretX: 183 });
  });
  it("001-R10: slides in from the left edge; caret clamps to 14px", () => {
    expect(place([r(0, 400, 20, 20)])).toMatchObject({ left: 8, caretX: 14 });
  });
  it("001-R11: null when the selection is out of view", () => {
    expect(place([r(300, 20, 100, 20)])).toBe(null);
  });
  it("001-R11: uses the first visible line of a partly scrolled-away selection", () => {
    expect(place([r(300, 60, 100, 20), r(300, 400, 100, 20)])).toMatchObject({ side: "above", top: 210 });
  });
  it("001-R10: zero-width rects (line ends) are ignored", () => {
    expect(place([r(300, 400, 0, 20), r(500, 420, 100, 20)])).toMatchObject({ side: "above", left: 450, top: 230 });
  });
  it("001-R10: a menu taller than the area stays at the area top", () => {
    const tall = QB.computePlacement({ rects: [r(300, 300, 100, 20)], menuSize: { width: 200, height: 600 }, area, gap: 10 });
    expect(tall).toMatchObject({ side: "pinned", top: 108 });
  });
});

describe("computePlacement, below preferred (001-D3)", () => {
  it("001-R10: below the selection by default", () => {
    expect(QB.computePlacement({ rects: [r(300, 300, 100, 20)], menuSize, area, gap: 10 })).toMatchObject({ side: "below", top: 330 });
  });
  it("001-R10: above when there is no room below", () => {
    expect(place([r(300, 500, 100, 20)], "below")).toMatchObject({ side: "above", top: 310 });
  });
  it("001-R10: pinned to the bottom edge when neither side fits", () => {
    expect(place([r(300, 130, 100, 20), r(300, 560, 100, 20)], "below")).toMatchObject({ side: "pinned", top: 412 });
  });
});

describe("visibleArea", () => {
  it("001-R10: intersects the viewport with the conversation vertically, 8px margin", () => {
    expect(
      QB.visibleArea({ viewport: { x: 0, y: 0, width: 800, height: 700 }, conversationRect: { top: 100, bottom: 600 } }),
    ).toEqual({ left: 8, right: 792, top: 108, bottom: 592 });
  });
  it("001-R10: a conversation taller than the window is clipped to the window", () => {
    expect(
      QB.visibleArea({ viewport: { x: 0, y: 50, width: 400, height: 300 }, conversationRect: { top: -200, bottom: 2000 } }),
    ).toEqual({ left: 8, right: 392, top: 58, bottom: 342 });
  });
});
