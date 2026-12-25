// Runs inside the scored page, before the page's own scripts. Everything here reads what a person or assistive
// technology gets: visible text, roles, names, focus and position. It never reads a class name or a data attribute.
(() => {
  const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

  /** On screen: rendered, not transparent, and not clipped away as text for screen readers only. */
  const visible = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const r = n.getBoundingClientRect();
      if (r.width <= 1 && r.height <= 1 && getComputedStyle(n).overflow !== 'visible') return false;
    }
    return true;
  };
  const text = (el) => norm(el.innerText);

  const DIALOG = 'dialog[open], [role="dialog"], [role="alertdialog"]';
  const dialog = () => [...document.querySelectorAll(DIALOG)].filter(visible).at(-1) ?? null;

  /** Every visible element that holds text of its own, with its whole text and its box. */
  const blocks = () =>
    [...document.querySelectorAll('body *')]
      .filter((el) => !/^(SCRIPT|STYLE|OPTION)$/.test(el.tagName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && visible(el))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { text: text(el), row: el.closest('tr, [role="row"]') ? text(el.closest('tr, [role="row"]')) : null, x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
      });

  /** The smallest visible elements whose text satisfies `test`. */
  const smallest = (test) => {
    const hit = [...document.querySelectorAll('body *')].filter((el) => !/^(SCRIPT|STYLE)$/.test(el.tagName) && test(text(el)) && visible(el));
    return hit.filter((el) => !hit.some((other) => other !== el && el.contains(other)));
  };

  const CONTROL = 'button, input, select, textarea, [role="button"], [role="textbox"]';
  const TIME = /\b\d{1,2}:\d{2}\b|\bjust now\b|\b(seconds?|minutes?) ago\b/i;
  const DECIDED = /\b(revok|remov|kept|keep|retain|reject|approv|declin|dismiss)/i;

  /** An audit entry: the smallest piece of text that says both what was decided and when. Not a table of accounts. */
  const entries = () =>
    smallest((t) => TIME.test(t) && DECIDED.test(t))
      .filter((el) => text(el).length <= 500)
      .filter((el) => ![...el.querySelectorAll(CONTROL)].some((c) => /^(revoke|keep|reject|approve)\b/i.test(norm(c.innerText || c.getAttribute('aria-label')))))
      .map(text);

  /** The text around the smallest element that matches, without the matched element: climbs until the surroundings get large. */
  const around = (source, flags, room) => {
    const el = smallest((t) => new RegExp(source, flags).test(t))[0];
    if (!el) return null;
    const own = text(el);
    let box = el;
    while (box.parentElement && box.parentElement !== document.body && text(box.parentElement).length <= own.length + room) box = box.parentElement;
    return { own, context: norm(text(box).replace(own, ' ')), controls: [...box.querySelectorAll('button, a[href], [role="button"], [role="link"]')].filter(visible).map((c) => norm(c.innerText || c.getAttribute('aria-label'))) };
  };

  /** Lists (or tables) that could be the agent's steps: two or more items, one of them matching. */
  const listsWith = (source, flags) =>
    [...document.querySelectorAll('ol, ul, [role="list"], table, [role="table"]')].filter(visible).filter((list) => {
      const items = [...list.querySelectorAll('li, [role="listitem"], tbody tr, [role="row"]')].filter(visible);
      return items.length >= 2 && items.some((item) => new RegExp(source, flags).test(text(item)));
    });

  /** Where on the screen a piece of text is drawn, so that it can be clicked as a person would. */
  const pointOf = (needle) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const at = n.data.indexOf(needle);
      if (at < 0 || !n.parentElement || !visible(n.parentElement)) continue;
      n.parentElement.scrollIntoView({ block: 'center' });
      const range = document.createRange();
      range.setStart(n, at);
      range.setEnd(n, at + needle.length);
      const r = range.getClientRects()[0];
      if (r && r.width) return { x: r.x + Math.min(20, r.width / 2), y: r.y + r.height / 2 };
    }
    return null;
  };

  /** Anything that acts on activation and names or points at the host. */
  const actsOn = (host) =>
    [...document.querySelectorAll('a, area, button, form, iframe, [role="link"], [role="button"]')]
      .filter((el) => {
        const target = `${el.href?.baseVal ?? el.href ?? ''} ${el.action ?? ''} ${el.formAction ?? ''} ${el.src ?? ''}`;
        if (target.includes(host)) return true;
        return /^(A|BUTTON)$/.test(el.tagName) || el.hasAttribute('role') ? text(el).includes(host) && !(el.tagName === 'A' && !el.hasAttribute('href') && !el.hasAttribute('role')) : false;
      })
      .map((el) => `<${el.tagName.toLowerCase()}> "${text(el).slice(0, 80)}"`);

  /* Colour, for the theme check. Any CSS colour is drawn on a canvas and read back as sRGB. */
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (css) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const luminance = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const backdrop = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0.5) return c;
    }
    return [255, 255, 255, 1];
  };
  const median = (values) => (values.length ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] : null);
  const screen = () => dialog() ?? document.querySelector('main') ?? document.body;
  /** The middle value of text and background lightness in the screen, and the sizes that density should change. */
  const look = () => {
    const own = [...screen().querySelectorAll('*')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && visible(el));
    const heights = (selector) => median([...screen().querySelectorAll(selector)].filter(visible).map((el) => el.getBoundingClientRect().height));
    return {
      text: median(own.map((el) => luminance(rgba(getComputedStyle(el).color)))),
      background: median(own.map((el) => luminance(backdrop(el)))),
      height: screen().scrollHeight,
      row: heights('tr, [role="row"]'),
      control: heights('button, input:not([type="checkbox"]):not([type="radio"]), select, textarea'),
    };
  };

  /* The keyboard walk */
  const INTERACTIVE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="combobox"]';
  const COMPOSITE = '[role="tablist"], [role="radiogroup"], [role="grid"], [role="treegrid"], [role="toolbar"], [role="menu"], [role="listbox"], [role="tree"]';
  const label = (el) => `<${el.tagName.toLowerCase()}> "${(norm(el.innerText) || el.getAttribute('aria-label') || el.labels?.[0]?.innerText || el.name || '').slice(0, 60)}"`;
  const SHOWN = ['outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'borderTopColor', 'borderBottomColor', 'borderTopWidth', 'borderBottomWidth', 'backgroundColor', 'color', 'textDecorationLine', 'transform'];
  const styleOf = (el, pseudo) => {
    const s = getComputedStyle(el, pseudo);
    // Without a style there is no outline, whatever its colour and width compute to.
    return SHOWN.map((p) => (s.outlineStyle === 'none' && p.startsWith('outline') ? 'none' : s[p])).join('|') + (pseudo ? s.content + s.opacity : '');
  };
  /** A focus indicator may be on the control, on what wraps it, or on what stands beside it, as with a custom checkbox. */
  const signature = (el) => {
    const near = [el, el.parentElement, el.parentElement?.parentElement, ...(el.labels ?? []), ...(el.parentElement?.children.length <= 6 ? el.parentElement.children : [])].filter((n) => n && n !== document.body && n !== document.documentElement);
    return [...new Set(near)].map((n) => styleOf(n) + styleOf(n, '::before') + styleOf(n, '::after')).join('\n');
  };
  let walk = null;
  const startWalk = () => {
    const scope = dialog() ?? document.body;
    const all = [...scope.querySelectorAll(INTERACTIVE)].filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.matches(':disabled') && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[inert]'));
    if (!dialog()) document.activeElement?.blur?.();
    walk = { all, before: new Map(all.map((el) => [el, signature(el)])), seen: new Set(), first: null, last: null, bare: [], trapped: null, done: false };
    return all.length;
  };
  /** Called after each press of Tab. Returns true when the walk is over. */
  const stepWalk = () => {
    let el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return (walk.done = walk.seen.size > 0 || walk.all.length === 0);
    if (el === walk.first && el !== walk.last) return (walk.done = true);
    if (walk.seen.has(el)) {
      if (walk.all.length > 1) walk.trapped = label(el);
      return (walk.done = true);
    }
    for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
    walk.first ??= el;
    walk.last = el;
    walk.seen.add(el);
    if (walk.before.has(el) && walk.before.get(el) === signature(el)) walk.bare.push(label(el));
    return false;
  };
  const endWalk = () => {
    const seen = [...walk.seen];
    const missed = walk.all.filter((el) => {
      if (walk.seen.has(el) || !el.isConnected) return false;
      if (el.type === 'radio' && el.name) return !seen.some((s) => s.type === 'radio' && s.name === el.name);
      const group = el.closest(COMPOSITE);
      return !(group && seen.some((s) => group.contains(s)));
    });
    // Looks clickable, holds no control and is in none: usable with a mouse only.
    const mouseOnly = [...(dialog() ?? document.body).querySelectorAll('*')].filter(
      (el) => visible(el) && getComputedStyle(el).cursor === 'pointer' && getComputedStyle(el.parentElement).cursor !== 'pointer' && !el.closest(`${INTERACTIVE}, label, [role="option"], [tabindex]`) && !el.querySelector(`${INTERACTIVE}, label`),
    );
    return { stops: seen.length, controls: walk.all.length, missed: missed.map(label), mouseOnly: mouseOnly.map(label), bare: walk.bare, trapped: walk.trapped, finished: walk.done };
  };

  window.__score = { blocks, entries, around, pointOf, actsOn, look, startWalk, stepWalk, endWalk, dialogs: () => [...document.querySelectorAll(DIALOG)].filter(visible).length, text: () => text(document.body), steps: (s, f) => listsWith(s, f).map(text) };
})();
