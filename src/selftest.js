"use strict";
// TEMPORARY diagnostic (debugging the live page, 2026-11-29). Remove once the cause is found.
// Open a session URL with #qb-selftest: selects text in the first assistant message, opens the menu,
// clicks Accept, and writes a step-by-step report into <pre id="qb-selftest-report">. Never sends.
(() => {
  const QB = globalThis.QuoteBar;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const describe = (el) =>
    el
      ? `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${el.getAttribute("data-testid") ? `[data-testid=${el.getAttribute("data-testid")}]` : ""}${el.hasAttribute("contenteditable") ? "[contenteditable]" : ""}`
      : null;

  function chain(el) {
    const parts = [];
    for (let a = el, n = 0; a && n < 14; a = a.parentElement, n++) parts.push(describe(a) + (a.getAttribute("aria-label") ? `{${a.getAttribute("aria-label")}}` : ""));
    return parts.join(" < ");
  }

  async function run() {
    const r = { at: new Date().toISOString(), steps: [] };
    const step = (name, data) => r.steps.push({ name, ...data });
    const out = document.getElementById("qb-selftest-report") || document.createElement("pre");
    out.id = "qb-selftest-report";
    out.hidden = true;
    document.body.appendChild(out);
    const write = () => {
      out.textContent = JSON.stringify(r, null, 1);
      let panel = document.getElementById("qb-selftest-panel");
      if (!panel) {
        panel = document.createElement("div");
        panel.id = "qb-selftest-panel";
        panel.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483647;width:420px;max-height:60vh;overflow:auto;background:#fff;color:#000;border:2px solid #2c5bd0;border-radius:8px;padding:10px;font:12px/1.4 ui-monospace,monospace;white-space:pre-wrap";
        const btn = document.createElement("button");
        btn.textContent = "Copy self-test report";
        btn.style.cssText = "display:block;margin-bottom:8px;padding:6px 10px;font:inherit;cursor:pointer";
        btn.onclick = () => navigator.clipboard.writeText(out.textContent).then(() => (btn.textContent = "Copied"));
        const body = document.createElement("div");
        body.id = "qb-selftest-body";
        panel.append(btn, body);
        document.body.appendChild(panel);
      }
      document.getElementById("qb-selftest-body").textContent = out.textContent;
    };
    try {
      const ctl = QB._ctl;
      step("start", { started: !!ctl, isSession: QB.isSessionUrl(location.href) });
      const convs = [...document.querySelectorAll('[data-testid="epitaxy-virtual-transcript"]')];
      const boxes = [...document.querySelectorAll('[data-testid="code-prompt-input"], [data-message-box][contenteditable="true"]')];
      step("page", {
        conversations: convs.length,
        iframes: [...document.querySelectorAll("iframe")].map((f) => (f.getAttribute("src") || "").slice(0, 80) + " " + (f.getAttribute("title") || "")),
        boxes: boxes.map(describe),
        composerForEach: convs.map((c) => describe(QB.composerFor(c))),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        convChains: convs.map(chain),
        boxChains: boxes.map(chain),
        editors: [...document.querySelectorAll('[contenteditable="true"]')].map((e) => ({ el: describe(e), attrs: [...e.attributes].map((a) => a.name).join(" "), chain: chain(e) })),
      });
      // Try every pane: select text in its first message and click Accept.
      for (const [i, conv] of convs.entries()) {
        const para = conv.querySelector('[data-testid="assistant-message"] p, [data-testid="user-message"] p, p');
        const tn = para && [...para.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim().length > 3);
        if (!tn) { step("pane" + i, { skipped: "no text" }); continue; }
        const rg = document.createRange();
        rg.setStart(tn, 0);
        rg.setEnd(tn, Math.min(12, tn.textContent.length));
        const sl = document.getSelection();
        sl.removeAllRanges();
        sl.addRange(rg);
        QB._ctl.place();
        const open = QB._ctl.menu.isOpen();
        const box = QB.composerFor(conv);
        if (open) QB._ctl.menu.root.querySelector('[data-id="accept"]').click();
        await wait(500);
        step("pane" + i, { selected: sl.toString() || rg.toString(), menuOpened: open, box: describe(box), boxText: box ? QB.readComposerText(box) : null, note: QB._ctl.menu.root.querySelector(".note:not([hidden])")?.textContent ?? null });
      }
      return write();
      const p = document.querySelector('[data-testid="assistant-message"] p');
      step("target", { found: !!p, text: p?.textContent.slice(0, 60) });
      if (!p) return write();
      const textNode = [...p.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim().length > 5) || p.firstChild;
      const range = document.createRange();
      range.setStart(textNode, 0);
      range.setEnd(textNode, Math.min(20, textNode.textContent.length));
      const sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      step("selected", { text: sel.toString(), conv: describe(QB.conversationFor(textNode)) });
      ctl.place();
      const host = ctl.menu.host;
      step("menu", { open: ctl.menu.isOpen(), left: host.style.left, top: host.style.top, cls: ctl.menu.el.className });
      if (!ctl.menu.isOpen()) return write();

      const box = QB.composerFor(QB.conversationFor(textNode));
      step("composer", { box: describe(box), before: box ? QB.readComposerText(box) : null, html: box?.innerHTML.slice(0, 300) });
      let pasteSeen = null;
      box?.addEventListener("paste", (e) => (pasteSeen = { prevented: e.defaultPrevented, html: e.clipboardData?.getData("text/html").slice(0, 200) }), { once: true });
      ctl.menu.root.querySelector('[data-id="accept"]').click();
      await wait(400);
      step("after", {
        pasteSeen,
        pastePreventedAfterDispatch: pasteSeen ? "see prevented (read at bubble on box, before editor?)" : null,
        menuOpen: ctl.menu.isOpen(),
        note: ctl.menu.root.querySelector(".note:not([hidden])")?.textContent ?? null,
        text: box ? QB.readComposerText(box) : null,
        html: box?.innerHTML.slice(0, 600),
        activeIsBox: document.activeElement === box,
        sendButtons: [...document.querySelectorAll('button[aria-label*="Send" i], button[data-testid*="send" i]')].map((b) => ({ label: b.getAttribute("aria-label"), disabled: b.disabled || b.getAttribute("aria-disabled") })),
      });
    } catch (e) {
      step("error", { message: String(e && e.stack ? e.stack : e) });
    }
    write();
  }

  const maybeRun = () => { if (location.hash === "#qb-selftest") setTimeout(run, 2500); };
  maybeRun();
  window.addEventListener("hashchange", maybeRun);
})();

// TEMPORARY: #qb-dom… writes a compact outline of the page's structural hooks into <pre id="qb-dom-report">.
(() => {
  const KEEP = ["data-testid", "role", "aria-label", "contenteditable", "data-cds", "data-message-box", "id"];
  function outline() {
    const lines = [];
    const walk = (el, depth) => {
      if (lines.length > 900) return;
      const tag = el.tagName.toLowerCase();
      if (tag === "svg" || tag === "script" || tag === "style" || tag === "path" || el.id === "qb-dom-report") return;
      const attrs = KEEP.filter((a) => el.hasAttribute(a)).map((a) => `${a}=${(el.getAttribute(a) || "").slice(0, 40)}`);
      const interesting = attrs.length > 0 || tag === "iframe" || tag === "main" || tag === "aside" || tag === "nav";
      let d = depth;
      if (interesting) {
        let txt = "";
        if (tag === "button" || tag === "p" || el.getAttribute("role") === "tab") txt = ` "${(el.textContent || "").trim().slice(0, 30)}"`;
        lines.push(`${" ".repeat(Math.min(depth, 40))}${tag}${attrs.length ? "[" + attrs.join(" ") + "]" : ""}${txt}`);
        d = depth + 1;
      }
      if (tag === "p" || tag === "button") return;
      for (const c of el.children) walk(c, d);
    };
    walk(document.body, 0);
    return lines.join("\n");
  }
  function selectLikeMouse() {
    const p = document.querySelector('[data-testid="assistant-message"] p');
    const tn = p && [...p.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim().length > 5);
    if (!tn) return;
    const rg = document.createRange();
    rg.setStart(tn, 0);
    rg.setEnd(tn, Math.min(10, tn.textContent.length));
    const r = rg.getBoundingClientRect();
    const opts = { bubbles: true, cancelable: true, composed: true, clientX: r.right, clientY: r.top + r.height / 2, button: 0 };
    p.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: r.left }));
    p.dispatchEvent(new MouseEvent("mousedown", { ...opts, clientX: r.left }));
    const sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(rg);
    p.dispatchEvent(new PointerEvent("pointerup", opts));
    p.dispatchEvent(new MouseEvent("mouseup", opts));
  }
  const go = () => {
    if (location.hash.startsWith("#qb-select")) selectLikeMouse();
    else if (!location.hash.startsWith("#qb-dom")) return;
    setTimeout(() => {
      const out = document.getElementById("qb-dom-report") || document.createElement("pre");
      out.id = "qb-dom-report";
      out.hidden = true;
      out.textContent = outline();
      document.body.appendChild(out);
    }, 1500);
  };
  go();
  window.addEventListener("hashchange", go);
})();
