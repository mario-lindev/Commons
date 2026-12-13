/* Commons shell: a sidebar on every Canvas page plus, on the home page, the Commons app (to-do, grades and what-if, focus, notes).
 * Courses, announcements, assignments, calendar and inbox open Canvas's own pages, themed. */
(function () {
  const { feature, h, styleTag } = Commons;
  const K = CommonsUIKit;
  const S = () => Commons.settings;
  const Store = CommonsStore;
  const G = () => window.gsap;

  const APP_VIEWS = { overview: "Home", grades: "Grades", focus: "Focus", notes: "Notes" };
  const state = { mounted: false, open: false, view: "overview", params: {}, viewState: {}, hold: 0, palette: null, modal: null };
  let host, root, app, railEl, stageEl, viewEl, crumbsEl, toastEl, canvasBtn;
  let reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isHome = () => Commons.page.isDashboard;
  const railWidth = () => (!S().takeover ? 0 : S().railCollapsed || innerWidth < 760 ? 64 : 240);

  // ---------- Canvas layout: hide Canvas's own nav, make room for the sidebar ----------
  // Canvas reserves room for its own left nav (84px, or ~200px when expanded) in ways that vary by
  // version. We hide that nav, then measure where Canvas content really starts and pad only the difference.
  let extraOffset = 0;
  function layoutCss() {
    const w = railWidth();
    const pad = Math.max(0, w - extraOffset);
    const take = S().takeover ? `#header.ic-app-header, .ic-app-header, #header { display: none !important; }
body { padding-left: ${pad}px !important; }
.ic-Layout-wrapper, #wrapper, #mobile-header { margin-left: 0 !important; margin-inline-start: 0 !important; }` : "";
    return `${take}
html.commons-open, html.commons-open body { overflow: hidden !important; }
#commons-shell-host { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; }
html:not(.commons-open) #commons-shell-host { z-index: 999; }`;
  }

  function applyLayout() {
    styleTag("commons-shell-layout", layoutCss());
    if (!S().takeover) return;
    requestAnimationFrame(() => {
      const el = document.querySelector("#wrapper, .ic-Layout-wrapper, #main");
      if (!el) return;
      const w = railWidth();
      const pad = parseFloat(getComputedStyle(document.body).paddingLeft) || 0;
      const reserved = Math.round(el.getBoundingClientRect().left - pad); // space Canvas adds on its own
      const next = Math.max(0, Math.min(w, reserved));
      if (Math.abs(next - extraOffset) > 1) { extraOffset = next; styleTag("commons-shell-layout", layoutCss()); }
    });
  }

  function fontLink() { CommonsThemes.loadFont(S().customFont, document); }

  function lum(hex) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(hex || "");
    if (!m) return 1;
    const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function applyTheme() {
    if (!app) return;
    const t = CommonsThemes.resolve(S());

    const lightRail = lum(t.rail) > 0.55;
    const rail = lightRail
      ? `--c-railActive:${t.surface};--c-railHover:color-mix(in oklab,${t.railInk} 6%,transparent);--c-railLine:color-mix(in oklab,${t.railInk} 10%,transparent);`
      : `--c-railActive:color-mix(in oklab,${t.railInk} 14%,transparent);--c-railHover:color-mix(in oklab,${t.railInk} 8%,transparent);--c-railLine:color-mix(in oklab,${t.railInk} 12%,transparent);`;
    app.setAttribute("style", CommonsThemes.cssVars(t) + rail + `--c-font:${CommonsThemes.fontFamily(S().customFont)};`);
    app.classList.toggle("dark", t.mode === "dark");
    app.classList.toggle("collapsed", !!S().railCollapsed);
    app.classList.toggle("compact", S().density === "compact");
    const r = Number(S().roundness);
    if (Number.isFinite(r) && r !== 8) app.style.cssText += `--r-sm:${Math.round(r * 0.75)}px;--r-md:${r}px;--r-lg:${Math.round(r * 1.5)}px;`;
    fontLink();
  }

  // ---------- mount ----------
  function mount() {
    if (state.mounted) return;
    state.mounted = true;
    host = document.createElement("div");
    host.id = "commons-shell-host";
    document.documentElement.append(host);
    root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = window.CommonsShellCSS;
    app = h("div", { class: "app" });
    railEl = h("nav", { class: "rail", "aria-label": "Commons" });
    crumbsEl = h("div", { class: "crumbs" });
    viewEl = h("main", { class: "view", tabindex: -1 });
    canvasBtn = h("button", { class: "btn ghost", type: "button", onclick: () => setOpen(false) });
    stageEl = h("div", { class: "stage" },
      h("header", { class: "top" }, crumbsEl,
        h("button", { class: "searchbtn", type: "button", onclick: () => openPalette(), "aria-label": "Search" },
          K.icon("search", 16), h("span", {}, "Search"), h("kbd", {}, /Mac/.test(navigator.platform) ? "⌘K" : "Ctrl K")),
        canvasBtn),
      viewEl);
    toastEl = h("div", { class: "toast", role: "status", "aria-live": "polite" });
    app.append(railEl, stageEl, toastEl);
    root.append(style, app);
    applyTheme();
    G()?.matchMedia?.().add("(prefers-reduced-motion: reduce)", () => { reduceMotion = true; return () => { reduceMotion = false; }; });
  }

  // ---------- sidebar ----------
  // Saved order plus any link added since it was saved, placed where it sits by default.
  function railOrder(saved) {
    const def = CommonsSettings.DEFAULTS.railOrder;
    const out = [...new Set((saved || def).filter((k) => def.includes(k)))];
    def.forEach((k, i) => { if (!out.includes(k)) { const before = def.slice(0, i).reverse().find((x) => out.includes(x)); out.splice(before ? out.indexOf(before) + 1 : 0, 0, k); } });
    return out;
  }
  window.CommonsRailOrder = railOrder;

  function renderRail() {
    const s = S();
    if (!s.takeover) {
      railEl.hidden = true;
      stageEl.style.left = "0";
      if (!root.querySelector(".launcher")) app.append(h("div", { class: "canvasbar launcher" }, h("button", { class: "btn", type: "button", onclick: () => go("overview") }, "Commons")));
      return;
    }
    root.querySelector(".launcher")?.remove();
    railEl.hidden = false;
    stageEl.style.left = "";
    const path = location.pathname;
    const courseHere = (path.match(/^\/courses\/(\d+)/) || [])[1];
    const tasks = Store.status === "ready" ? Store.tasks() : [];
    const dueNow = tasks.filter((t) => !t.done && t.due && K.dayDiff(t.due) <= 0).length;
    const appCur = (v) => (state.open && state.view === v ? "page" : null);
    const pathCur = (re) => (!state.open && re.test(path) ? "page" : null);
    const count = (n, hot) => (n && s.railCounts !== false ? h("span", { class: `count${hot ? " hot" : ""}` }, String(n)) : null);
    const appItem = (v, label, ic, badge) => h("li", {}, h("button", { class: "nav__item", type: "button", "aria-current": appCur(v), title: label, onclick: () => openApp(v) },
      K.icon(ic, 18), h("span", { class: "nav__label" }, label), badge));
    const linkItem = (href, label, ic, cur, badge) => h("li", {}, h("a", { class: "nav__item", href, "aria-current": cur, title: label },
      K.icon(ic, 18), h("span", { class: "nav__label" }, label), badge));
    const self = Store.data.self;
    const name = self?.short_name || self?.name || "";
    const courses = s.showCourses === false ? [] : Store.visibleCourses();
    const items = {
      overview: () => appItem("overview", "Home", "overview", count(dueNow, true)),
      courses: () => linkItem("/courses", "Courses", "courses", pathCur(/^\/courses\/?$/)),
      calendar: () => linkItem("/calendar", "Calendar", "calendar", pathCur(/^\/calendar/)),
      inbox: () => linkItem("/conversations", "Inbox", "inbox", pathCur(/^\/conversations/), count(Store.data.unread)),
      grades: () => appItem("grades", "Grades", "grades"),
      focus: () => appItem("focus", "Focus", "clock", Focus.running() ? h("span", { class: "count focus-time" }, Focus.clock()) : null),
      notes: () => appItem("notes", "Notes", "notes"),
    };
    const hidden = new Set(s.railHidden || []);
    const order = railOrder(s.railOrder).filter((k) => items[k] && !hidden.has(k));
    app.classList.toggle("nobrand", s.showBrand === false);
    railEl.replaceChildren(...[
      s.showBrand === false ? null : h("button", { class: "brand", type: "button", onclick: () => openApp("overview"), "aria-label": `${s.brandName || "Commons"} home` },
        h("span", { class: "brand__mark" }, K.icon("check", 14)), h("span", { class: "brand__text" }, s.brandName || "Commons")),
      h("ul", { class: "nav" }, ...order.map((k) => items[k]())),
      courses.length ? h("a", { class: "rail__section", href: "/courses" }, "Courses") : null,
      h("ul", { class: "nav" }, ...courses.map((c) => h("li", {}, h("a", { class: "nav__item course-link", href: `/courses/${c.id}`, title: c.name,
        "aria-current": !state.open && courseHere === String(c.id) ? "page" : null },
        h("span", { class: "cdot", style: { "--dot": Store.color(c.id) } }), h("span", { class: "nav__label" }, Store.short(c.id)))))),
      h("div", { class: "rail__spacer" }),
      h("ul", { class: "nav" }, h("li", {}, h("button", { class: "nav__item", type: "button", title: "Settings", onclick: () => openSettings() },
        K.icon("settings", 18), h("span", { class: "nav__label" }, "Settings")))),
      h("div", { class: "user" },
        h("a", { class: "avatar", href: "/profile/settings", title: "Account" }, self?.avatar_url && !/avatar-50\.png/.test(self.avatar_url) ? h("img", { src: self.avatar_url, alt: "" }) : (name[0] || "·").toUpperCase()),
        h("span", { class: "user__text" }, name || "Account"),
        h("button", { class: "iconbtn", type: "button", "aria-label": s.railCollapsed ? "Expand sidebar" : "Collapse sidebar", onclick: () => Commons.save({ railCollapsed: !s.railCollapsed }) },
          K.icon(s.railCollapsed ? "expand" : "collapse", 16)))].filter(Boolean));
  }

  // ---------- focus timer (survives Canvas page loads via localStorage) ----------
  const FOCUS_KEY = "commons-focus";
  const MODES = { focus: { label: "Focus", min: () => S().focusMinutes || 25 }, short: { label: "Short break", min: () => 5 }, long: { label: "Long break", min: () => 15 } };
  // The background page plays the sound. An extension that was just updated can't be reached until the page reloads.
  const tell = (msg) => { try { return Promise.resolve(chrome.runtime.sendMessage(msg)).catch(() => null); } catch { return Promise.resolve(null); } };
  const Focus = {
    s: (() => { try { return JSON.parse(localStorage.getItem(FOCUS_KEY)) || null; } catch { return null; } })(),
    get() {
      const today = new Date().toDateString();
      if (!this.s) this.s = { mode: "focus", endAt: null, left: MODES.focus.min() * 60, task: null, day: today, done: 0 };
      if (this.s.day !== today) Object.assign(this.s, { day: today, done: 0 });
      return this.s;
    },
    persist() {
      try { localStorage.setItem(FOCUS_KEY, JSON.stringify(this.s)); } catch {}
      this.sync();
    },
    sync() { const { endAt } = this.get(); if (endAt !== this.told) { this.told = endAt; tell({ type: "timer", endAt }); } },
    running() { return !!this.get().endAt; },
    remaining() { const f = this.get(); return Math.max(0, f.endAt ? Math.round((f.endAt - Date.now()) / 1000) : f.left); },
    total() { return MODES[this.get().mode].min() * 60; },
    clock(sec = this.remaining()) { return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; },
    start() { const f = this.get(); if (!f.endAt) { f.endAt = Date.now() + (f.left || this.total()) * 1000; this.persist(); tick(); renderSoon(); } },
    pause() { const f = this.get(); if (f.endAt) { f.left = this.remaining(); f.endAt = null; this.persist(); renderSoon(); } },
    reset() { const f = this.get(); f.endAt = null; f.left = this.total(); this.persist(); renderSoon(); },
    mode(m) { const f = this.get(); f.mode = m; f.endAt = null; f.left = MODES[m].min() * 60; this.persist(); renderSoon(); },
    testSound() { return tell({ type: "timer-test" }); },
    task(key) { this.get().task = key || null; this.persist(); },
    MODES,
  };
  let focusTimer = 0;
  function tick() {
    clearInterval(focusTimer);
    if (!Focus.running()) { document.title = document.title.replace(/^\d+:\d\d · /, ""); return; }
    const step = () => {
      const left = Focus.remaining();
      const label = Focus.clock(left);
      root?.querySelectorAll(".focus-time").forEach((el) => (el.textContent = label));
      document.title = `${label} · ${document.title.replace(/^\d+:\d\d · /, "")}`;
      if (left > 0) { Focus.sync(); return; }
      clearInterval(focusTimer);
      const f = Focus.get();
      const wasFocus = f.mode === "focus";
      tell({ type: "timer-ended", endAt: f.endAt });
      if (wasFocus) f.done += 1;
      const next = wasFocus ? (f.done % 4 === 0 ? "long" : "short") : "focus";
      Object.assign(f, { mode: next, endAt: null, left: MODES[next].min() * 60 });
      Focus.persist();
      document.title = document.title.replace(/^\d+:\d\d · /, "");
      toast(wasFocus ? `Nice work. Take a ${next === "long" ? "15" : "5"} minute break.` : "Break's over. Ready for another round?", { label: "Start", run: () => Focus.start() });
      renderSoon();
    };
    step();
    focusTimer = setInterval(step, 1000);
  }

  // ---------- app views ----------
  const ctx = {
    render: () => renderSoon(),
    get params() { return state.params; },
    get state() { return state.viewState; },
    go: (v, p) => go(v, p),
    toast,
    checkOff,
    removeTask,
    slideInk,
    closeSettings,
    focus: Focus,
  };

  // Home on another Canvas page means "go to the Canvas home page", which is where Commons lives.
  function openApp(view) {
    if (view === "overview" && !isHome()) { location.href = "/"; return; }
    go(view);
  }

  function renderView() {
    if (!state.open) return;
    const fn = CommonsViews.views[state.view] || CommonsViews.views.overview;
    crumbsEl.replaceChildren(h("strong", {}, APP_VIEWS[state.view] || "Home"));
    canvasBtn.replaceChildren(K.icon("canvas", 15), isHome() ? "Classic Canvas" : "Back to Canvas");
    let el;
    try { el = fn(ctx); } catch (err) {
      console.warn("[Commons] view failed", err);
      el = h("div", { class: "page" }, h("div", { class: "banner error" }, "Something went wrong here.", h("button", { class: "btn small ghost", onclick: () => go("overview") }, "Back home")));
    }
    const y = viewEl.scrollTop;
    viewEl.replaceChildren(el);
    if (state.keepScroll) viewEl.scrollTop = y;
    state.keepScroll = false;
  }

  let raf = 0;
  function renderSoon() {
    if (raf) return;
    const run = () => {
      if (!raf) return;
      raf = 0;
      renderRail();
      if (state.hold) return;
      const active = root.activeElement;
      const typing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) && viewEl.contains(active);
      if (!typing && state.view !== "notes") { state.keepScroll = true; renderView(); }
    };
    raf = requestAnimationFrame(run);
    setTimeout(run, 120); // background tabs pause animation frames
  }

  function go(view, params = {}) {
    state.view = APP_VIEWS[view] ? view : "overview";
    state.params = { ...params };
    setOpen(true);
    viewEl.scrollTop = 0;
  }

  function setOpen(open) {
    state.open = open;
    app.classList.toggle("open", open);
    document.documentElement.classList.toggle("commons-open", open);
    if (isHome()) { try { open ? sessionStorage.removeItem("commons-home-closed") : sessionStorage.setItem("commons-home-closed", "1"); } catch {} }
    renderRail();
    renderView();
    if (open && Store.status !== "ready") Store.load();
    if (open) viewEl.focus({ preventScroll: true });
  }

  // ---------- motion ----------
  const dur = (d) => (reduceMotion ? 0 : d);

  function slideInk(tabs, ink) {
    requestAnimationFrame(() => {
      const sel = tabs.querySelector('[aria-selected="true"]');
      if (!sel || !ink.isConnected) return;
      const to = { x: sel.offsetLeft, width: sel.offsetWidth };
      const g = G();
      if (!g) { Object.assign(ink.style, { transform: `translateX(${to.x}px)`, width: `${to.width}px` }); return; }
      if (!ink._placed || reduceMotion) { g.set(ink, to); ink._placed = true; return; }
      g.to(ink, { ...to, duration: 0.3, ease: "power3.out", overwrite: "auto" });
    });
  }

  function collapse(tl, li, at) {
    tl.set(li, { overflow: "hidden", pointerEvents: "none" }, at)
      .to(li, { autoAlpha: 0, x: 6, duration: dur(0.2), ease: "power2.in" }, at)
      .to(li, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, borderTopWidth: 0, duration: dur(0.26), ease: "power3.inOut" }, `${at}+=0.14`);
  }

  // Things-style check-off: the circle pops, the tick draws, the row folds away, Undo stays on screen.
  function checkOff(row, li, btn) {
    const done = !row.done;
    btn.setAttribute("aria-checked", String(done));
    li.classList.toggle("done", done);
    state.hold++;
    const save = Store.setDone(row, done).catch(() => {});
    // Settle once, whether the animation completes or the tab is in the background and frames are paused.
    let settled = false;
    const finish = () => { if (settled) return; settled = true; save.then(() => { state.hold = Math.max(0, state.hold - 1); renderSoon(); }); };
    setTimeout(finish, 1400);
    const g = G();
    if (g) {
      const tick = btn.querySelector(".tick");
      tick.style.transition = "none";
      const tl = g.timeline({ onComplete: finish });
      if (done) {
        tl.fromTo(btn, { scale: 0.72 }, { scale: 1, duration: dur(0.4), ease: "back.out(3)" }, 0)
          .fromTo(tick, { strokeDashoffset: 12 }, { strokeDashoffset: 0, duration: dur(0.22), ease: "power2.out" }, 0.06);
        collapse(tl, li, reduceMotion ? 0 : 0.5);
      } else collapse(tl, li, 0);
    } else setTimeout(finish, 200);
    toast(done ? (row.kind === "canvas" ? "Done. Synced to Canvas" : "Done") : "Moved back to your list",
      { label: "Undo", run: () => Store.setDone(row, !done).then(renderSoon) });
  }

  function removeTask(row, li) {
    state.hold++;
    const task = { ...row.task };
    let settled = false;
    const finish = () => { if (settled) return; settled = true; Store.removeTask(row.key).then(() => { state.hold = Math.max(0, state.hold - 1); renderSoon(); }); };
    setTimeout(finish, 900);
    const g = G();
    if (g) { const tl = g.timeline({ onComplete: finish }); collapse(tl, li, 0); } else finish();
    toast("Task deleted", { label: "Undo", run: () => Store.addTask({ title: task.title, due: task.due, courseId: task.courseId || "" }) });
  }

  function toast(msg, action) {
    clearTimeout(toastEl._t);
    toastEl.replaceChildren(h("span", {}, msg), action ? h("button", { type: "button", onclick: () => { action.run(); hideToast(); } }, action.label) : null);
    const g = G();
    if (g) g.fromTo(toastEl, { autoAlpha: 0, y: 12, xPercent: -50 }, { autoAlpha: 1, y: 0, xPercent: -50, duration: dur(0.24), ease: "power3.out", overwrite: true });
    else Object.assign(toastEl.style, { visibility: "visible", opacity: 1 });
    toastEl._t = setTimeout(hideToast, action ? 5000 : 2200);
  }
  function hideToast() {
    clearTimeout(toastEl._t);
    const g = G();
    if (g && !document.hidden) g.to(toastEl, { autoAlpha: 0, y: 6, duration: dur(0.16), ease: "power2.in", overwrite: true });
    else { g?.killTweensOf(toastEl); Object.assign(toastEl.style, { visibility: "hidden", opacity: 0 }); }
  }

  // ---------- settings popup ----------
  function openSettings(tab) {
    if (state.modal) return;
    const prev = root.activeElement || document.activeElement;
    state.modal = CommonsViews.settingsDialog(ctx, tab);
    state.modal._prev = prev;
    app.append(state.modal);
    document.documentElement.classList.add("commons-open");
    const g = G();
    if (g) {
      g.fromTo(state.modal, { autoAlpha: 0 }, { autoAlpha: 1, duration: dur(0.16) });
      g.fromTo(state.modal.querySelector(".modal__box"), { scale: 0.98, y: 8 }, { scale: 1, y: 0, duration: dur(0.24), ease: "power3.out" });
    }
    state.modal.querySelector(".iconbtn")?.focus();
  }
  function closeSettings() {
    const el = state.modal;
    if (!el) return;
    state.modal = null;
    if (!state.open) document.documentElement.classList.remove("commons-open");
    const g = G();
    const done = () => { el.remove(); el._prev?.focus?.(); };
    if (g && !reduceMotion) g.to(el, { autoAlpha: 0, duration: 0.12, onComplete: done }); else done();
  }

  // ---------- command palette ----------
  function openPalette() {
    if (state.palette) return;
    const prev = root.activeElement || document.activeElement;
    const input = h("input", { type: "text", placeholder: "Search tasks, courses and pages", "aria-label": "Search", autocomplete: "off", spellcheck: "false" });
    const list = h("ul", { class: "palette__list", role: "listbox" });
    let items = [], idx = 0;
    const close = () => { state.palette?.remove(); state.palette = null; prev?.focus?.(); };
    const run = (it) => { close(); it.run(); };
    const nav = (href) => () => { location.href = href; };
    const everything = [];
    for (const [v, l, ic] of [["overview", "Home", "overview"], ["grades", "Grades and what-if", "grades"], ["grades", "GPA calculator", "grades"], ["focus", "Focus timer", "clock"], ["notes", "Notes", "notes"]]) everything.push({ group: "Go to", label: l, icon: ic, run: () => openApp(v) });
    everything.push({ group: "Go to", label: "Calendar", icon: "calendar", run: nav("/calendar") }, { group: "Go to", label: "Inbox", icon: "inbox", run: nav("/conversations") },
      { group: "Go to", label: "Settings", icon: "settings", run: () => openSettings() });
    for (const c of Store.data.courses) everything.push({ group: "Courses", label: Store.short(c.id), sub: c.name, icon: "courses", run: nav(`/courses/${c.id}`) });
    for (const t of Store.tasks().filter((x) => !x.done).slice(0, 200)) everything.push({ group: "To-do", label: t.title, sub: t.courseId ? Store.short(t.courseId) : "", icon: "tasks", run: t.url ? nav(t.url) : () => openApp("overview") });
    const t = CommonsThemes.resolve(S());
    everything.push({ group: "Actions", label: t.mode === "dark" ? "Light theme" : "Dark theme", icon: t.mode === "dark" ? "sun" : "moon",
      run: () => Commons.save({ theme: t.mode === "dark" ? S().themeLight || "commons" : S().themeDark || "midnight", themeSchedule: "fixed" }) });
    everything.push({ group: "Actions", label: "Sync with Canvas", icon: "refresh", run: () => Store.load(true).then(() => toast("Synced")) });
    everything.push({ group: "Actions", label: "Export due dates to a calendar file", icon: "download", run: () => window.CommonsExportIcs?.() });
    const paint = () => {
      const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      items = (words.length ? everything.filter((it) => words.every((w) => `${it.label} ${it.sub || ""}`.toLowerCase().includes(w))) : everything.filter((it) => it.group !== "To-do")).slice(0, 50);
      idx = Math.min(idx, Math.max(0, items.length - 1));
      const out = [];
      let last = "";
      items.forEach((it, i) => {
        if (it.group !== last) { out.push(h("li", { class: "palette__group", role: "presentation" }, it.group)); last = it.group; }
        out.push(h("li", { class: "palette__item", role: "option", "aria-selected": String(i === idx), onclick: () => run(it), onmousemove: () => { if (idx !== i) { idx = i; paint(); } } },
          K.icon(it.icon, 16), h("span", { class: "grow" }, it.label), it.sub && it.group !== "Courses" ? h("small", {}, it.sub) : null));
      });
      list.replaceChildren(...(out.length ? out : [h("li", { class: "palette__group" }, "No matches")]));
      list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    };
    input.addEventListener("input", () => { idx = 0; paint(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { idx = Math.min(items.length - 1, idx + 1); paint(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { idx = Math.max(0, idx - 1); paint(); e.preventDefault(); }
      else if (e.key === "Enter" && items[idx]) { run(items[idx]); e.preventDefault(); }
      else if (e.key === "Escape") { close(); e.preventDefault(); e.stopPropagation(); }
    });
    state.palette = h("div", { class: "palette", role: "dialog", "aria-label": "Search", onclick: (e) => { if (e.target === state.palette) close(); } },
      h("div", { class: "palette__box" }, h("div", { class: "palette__input" }, K.icon("search", 18), input, h("kbd", {}, "esc")), list));
    app.append(state.palette);
    G()?.fromTo(state.palette.firstChild, { scale: 0.98, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: dur(0.16), ease: "power2.out" });
    paint();
    input.focus();
  }

  function onKey(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); e.stopPropagation();
      state.palette ? (state.palette.remove(), (state.palette = null)) : openPalette();
      return;
    }
    if (e.key === "Escape" && !state.palette) {
      if (state.modal) { closeSettings(); e.preventDefault(); }
      else if (state.open && !isHome()) { setOpen(false); e.preventDefault(); }
    }
  }

  // ---------- Canvas pages: short course names in the breadcrumb ----------
  function shortenCrumbs() {
    const id = (location.pathname.match(/^\/courses\/(\d+)/) || [])[1];
    const c = id && Store.course(id);
    if (!c) return;
    const short = Store.short(id);
    for (const el of document.querySelectorAll("#breadcrumbs a span, #breadcrumbs li > span, .ic-app-crumbs a span")) {
      const txt = el.textContent.trim();
      if (txt && (txt === c.name || txt === c.course_code)) { el.textContent = short; el.closest("a")?.setAttribute("title", c.name); }
    }
  }

  // ---------- feature ----------
  let booted = false;
  feature("commons-shell", {
    keys: ["takeover", "openOnHome", "railCollapsed"],
    async run(s) {
      applyLayout();
      if (booted) { applyTheme(); renderRail(); return; }
      booted = true;
      mount();
      Store.on(() => { renderSoon(); shortenCrumbs(); });
      window.addEventListener("keydown", onKey, true);
      let rt;
      window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(applyLayout, 120); });
      // Canvas toggles its nav width with a body class; re-measure when it does.
      new MutationObserver(applyLayout).observe(document.body, { attributes: true, attributeFilter: ["class"] });
      window.addEventListener("focus", () => { if (Date.now() - Store.loadedAt > 120e3) Store.load(); });
      CommonsSettings.onChange((patch) => {
        const keys = Object.keys(patch);
        if (keys.some((k) => ["theme", "themeSchedule", "themeLight", "themeDark", "themeFrom", "themeTo", "customTheme", "accentColor", "customFont", "railCollapsed", "density", "roundness"].includes(k))) applyTheme();
        if (keys.some((k) => ["showBrand", "brandName", "railOrder", "railHidden", "showCourses", "courseOrder", "railCounts"].includes(k))) renderRail();
        if (keys.some((k) => ["homeLayout", "showGreeting", "todoStyle", "gpaGoal", "gpaTerms", "gpaView", "courseOrder", "todoDone", "customTasks"].includes(k))) renderSoon();
        if (keys.includes("railCollapsed") || keys.includes("takeover")) { applyLayout(); renderRail(); }
        if (keys.includes("hiddenCourses") || keys.includes("cardNicknames")) { Store._short = null; renderSoon(); }
        state.modal?.repaint();
      });
      await Store.hydrate();
      let wantOpen = false;
      if (isHome() && s.openOnHome) { try { wantOpen = !sessionStorage.getItem("commons-home-closed"); } catch { wantOpen = true; } }
      setOpen(wantOpen);
      tick(); // resume a running focus timer after a Canvas page load
      window.addEventListener("storage", (e) => { if (e.key === FOCUS_KEY) { try { Focus.s = JSON.parse(e.newValue); } catch {} tick(); renderSoon(); } });
      Commons.waitFor("#breadcrumbs, .ic-app-crumbs", 8000).then(shortenCrumbs);
      Store.load();
    },
    cleanup() {},
  });

  window.CommonsShell = { open: (v, p) => go(v || "overview", p), close: () => setOpen(false), toast, settings: (tab) => openSettings(tab) };
})();
