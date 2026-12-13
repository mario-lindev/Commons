/* Commons app views. Each view is a function(ctx) returning an element.
 * Anything that exists in Canvas (courses, announcements, assignments, calendar) links straight to Canvas;
 * the app only owns what Canvas lacks: the to-do list, GPA and notes. */
(function () {
  const { h } = Commons;
  const K = CommonsUIKit;
  const S = () => Commons.settings;
  const st = () => CommonsStore;
  const SVG = "http://www.w3.org/2000/svg";

  // ---------------- shared pieces ----------------
  const color = (id) => st().color(id);
  const dot = (id) => h("span", { class: "cdot", style: { "--dot": id ? color(id) : "var(--c-muted)" } });
  const visibleCourses = () => st().visibleCourses();

  function checkMark() {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 18 18"); svg.setAttribute("aria-hidden", "true");
    const ring = document.createElementNS(SVG, "circle");
    ring.setAttribute("class", "ring"); ring.setAttribute("cx", "9"); ring.setAttribute("cy", "9"); ring.setAttribute("r", "8");
    const tick = document.createElementNS(SVG, "path");
    tick.setAttribute("class", "tick"); tick.setAttribute("d", "M5.4 9.3l2.4 2.4 4.8-5.2");
    svg.append(ring, tick);
    return svg;
  }

  // Short, friendly due text. Old overdue work shows its date, not "36 days ago".
  function dueText(d) {
    if (!d) return { text: "", tone: "" };
    const diff = K.dayDiff(d);
    const past = new Date(d) < Date.now();
    const time = K.time(d);
    if (diff < -6) return { text: new Date(d).toLocaleDateString([], { month: "short", day: "numeric" }), tone: "late" };
    if (diff < 0) return { text: diff === -1 ? "Yesterday" : `${-diff} days ago`, tone: "late" };
    if (diff === 0) return { text: `Today ${time}`, tone: past ? "late" : "today" };
    if (diff === 1) return { text: `Tomorrow ${time}`, tone: "" };
    if (diff < 7) return { text: `${new Date(d).toLocaleDateString([], { weekday: "short" })} ${time}`, tone: "" };
    return { text: new Date(d).toLocaleDateString([], { month: "short", day: "numeric" }), tone: "" };
  }

  // Inline details under a to-do: steps, a time estimate and a note. Saved per task, works for Canvas items too.
  function taskDetail(row, ctx, li) {
    const s = st();
    const meta = { subtasks: [...(row.meta?.subtasks || [])], minutes: row.meta?.minutes || "", notes: row.meta?.notes || "" };
    const save = (patch) => { Object.assign(meta, patch); s.saveMeta(row, patch); paintBadges(); };
    const steps = h("ul", { class: "steps" });
    const paintSteps = () => steps.replaceChildren(...meta.subtasks.map((t, i) => {
      const cb = h("input", { type: "checkbox", checked: !!t.done, "aria-label": `Step done: ${t.title}` });
      cb.addEventListener("change", () => save({ subtasks: meta.subtasks.map((x, j) => (j === i ? { ...x, done: cb.checked } : x)) }) || paintSteps());
      return h("li", { class: `step${t.done ? " done" : ""}` }, h("label", {}, cb, h("span", {}, t.title)),
        h("button", { class: "iconbtn", type: "button", "aria-label": `Remove step ${t.title}`, onclick: () => { save({ subtasks: meta.subtasks.filter((_, j) => j !== i) }); paintSteps(); } }, K.icon("close", 13)));
    }));
    paintSteps();
    const stepIn = h("input", { class: "input", placeholder: "Add a step and press Enter", "aria-label": "New step", autocomplete: "off" });
    stepIn.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !stepIn.value.trim()) return;
      e.preventDefault();
      save({ subtasks: [...meta.subtasks, { title: stepIn.value.trim(), done: false }] }); stepIn.value = ""; paintSteps();
    });
    const est = h("div", { class: "chips", role: "radiogroup", "aria-label": "Time estimate" });
    const paintEst = () => est.replaceChildren(...[15, 30, 45, 60, 90, 120].map((m) =>
      h("button", { type: "button", class: "chip", role: "radio", "aria-checked": String(Number(meta.minutes) === m), onclick: () => { save({ minutes: Number(meta.minutes) === m ? "" : m }); paintEst(); } }, K.minutes(m))));
    paintEst();
    const note = h("textarea", { class: "input", rows: 3, placeholder: "Notes, links, what the teacher said…", "aria-label": "Notes" });
    note.value = meta.notes;
    let nt; note.addEventListener("input", () => { clearTimeout(nt); nt = setTimeout(() => save({ notes: note.value }), 400); });
    const paintBadges = () => {
      const b = li.querySelector(".row__badges");
      if (!b) return;
      const done = meta.subtasks.filter((x) => x.done).length;
      b.replaceChildren(meta.subtasks.length ? h("span", { class: "badge" }, `${done}/${meta.subtasks.length}`) : null,
        meta.minutes ? h("span", { class: "badge" }, K.minutes(Number(meta.minutes))) : null,
        meta.notes ? h("span", { class: "badge", title: "Has notes" }, K.icon("notes", 12)) : null);
    };
    return h("div", { class: "detail" },
      h("div", { class: "detail__col" }, h("span", { class: "detail__label" }, "Steps"), steps, stepIn),
      h("div", { class: "detail__col" }, h("span", { class: "detail__label" }, "Time it takes"), est,
        h("span", { class: "detail__label" }, "Notes"), note,
        h("div", { class: "detail__actions" },
          h("button", { class: "btn small ghost", type: "button", onclick: () => ctx.go("focus", { task: row.key }) }, K.icon("clock", 14), "Focus on this"),
          row.url ? h("a", { class: "btn small ghost", href: row.url }, "Open in Canvas") : null)));
  }

  function taskRow(row, ctx, { timeOnly } = {}) {
    const due = dueText(row.due);
    if (timeOnly && row.due) due.text = K.time(row.due);
    const late = !row.done && due.tone === "late";
    const m = row.meta || {};
    const stepsDone = (m.subtasks || []).filter((x) => x.done).length;
    const check = h("button", { class: "check", type: "button", role: "checkbox", "aria-checked": String(!!row.done), "aria-label": `${row.title}: mark ${row.done ? "not done" : "done"}` }, checkMark());
    const title = h("div", { class: "row__title" }, h("span", {}, row.title), row.missing && !row.done ? h("span", { class: "pill missing" }, "Missing") : null);
    const meta = h("div", { class: "row__meta" },
      row.courseId ? [dot(row.courseId), h("span", {}, st().short(row.courseId))] : h("span", {}, "My task"),
      due.text ? [h("span", { class: "sep" }, "·"), h("span", { class: due.tone }, due.text)] : null,
      h("span", { class: "row__badges" },
        m.subtasks?.length ? h("span", { class: "badge" }, `${stepsDone}/${m.subtasks.length}`) : null,
        m.minutes ? h("span", { class: "badge" }, K.minutes(Number(m.minutes))) : null,
        m.notes ? h("span", { class: "badge", title: "Has notes" }, K.icon("notes", 12)) : null));
    const text = row.url ? h("a", { class: "row__text", href: row.url }, title, meta) : h("div", { class: "row__text" }, title, meta);
    const open = ctx.state.detailKey === row.key;
    const more = h("button", { class: "iconbtn row__more", type: "button", "aria-expanded": String(open), "aria-label": `Details for ${row.title}`, title: "Steps, time and notes" }, K.icon("chevron", 15));
    const li = h("li", { class: `row${row.done ? " done" : ""}${late ? " late" : ""}${open ? " open" : ""}`, "data-key": row.key },
      check, text,
      row.kind === "custom" ? h("button", { class: "iconbtn row__del", type: "button", "aria-label": `Delete ${row.title}`, onclick: (e) => { e.stopPropagation(); ctx.removeTask(row, li); } }, K.icon("trash", 15)) : null,
      more);
    const toggle = () => {
      const isOpen = li.classList.toggle("open");
      more.setAttribute("aria-expanded", String(isOpen));
      ctx.state.detailKey = isOpen ? row.key : null;
      li.parentNode?.querySelectorAll(".row.open").forEach((o) => { if (o !== li) { o.classList.remove("open"); o.querySelector(".row__more")?.setAttribute("aria-expanded", "false"); o.querySelector(".detail")?.remove(); } });
      if (isOpen) { const d = taskDetail(row, ctx, li); li.append(d); ctx.reveal?.(d); } else li.querySelector(".detail")?.remove();
    };
    more.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
    if (open) li.append(taskDetail(row, ctx, li));
    check.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); ctx.checkOff(row, li, check); });
    if (row.url) li.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,textarea,label,.detail")) location.href = row.url; });
    else li.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,textarea,label,.detail")) toggle(); });
    return li;
  }

  function statusBanner() {
    const s = st();
    if (s.status !== "error") return null;
    return h("div", { class: "banner error", role: "alert" }, h("span", { style: { flex: 1 } }, "Couldn't reach Canvas. You may need to sign in again."),
      h("button", { class: "btn small ghost", onclick: () => s.load(true) }, "Try again"));
  }

  const skeletonRows = (n = 4) => h("ul", { class: "rows" }, ...[...Array(n)].map(() => h("li", { class: "row", "aria-hidden": "true" }, h("div", { class: "skeleton", style: { height: "20px", flex: "1" } }))));

  // ---------------- mini calendar (days open Canvas's calendar) ----------------
  function miniCalendar(state, tasks) {
    const box = h("section", { class: "card mcal", "aria-label": "Calendar" });
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const byDay = new Map();
    for (const t of tasks) if (t.due && !t.done) { const k = new Date(t.due).toDateString(); const v = byDay.get(k) || { n: 0, late: false }; v.n++; v.late ||= new Date(t.due) < Date.now(); byDay.set(k, v); }
    const paint = () => {
      const m = state.month;
      const first = new Date(m.getFullYear(), m.getMonth(), 1);
      const start = new Date(first); start.setDate(1 - first.getDay());
      const days = [...Array(42)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
      const cells = days[35].getMonth() !== m.getMonth() ? days.slice(0, 35) : days;
      const today = new Date().toDateString();
      const nav = (n) => () => { state.month = new Date(m.getFullYear(), m.getMonth() + n, 1); paint(); };
      box.replaceChildren(
        h("div", { class: "mcal__head" }, h("span", {}, m.toLocaleDateString([], { month: "long", year: "numeric" })),
          h("span", {}, h("button", { class: "iconbtn", "aria-label": "Previous month", onclick: nav(-1) }, K.icon("left", 16)),
            h("button", { class: "iconbtn", "aria-label": "Next month", onclick: nav(1) }, K.icon("chevron", 16)))),
        h("div", { class: "mcal__grid" }, ...["S", "M", "T", "W", "T", "F", "S"].map((d) => h("span", { class: "mcal__dow", "aria-hidden": "true" }, d)),
          ...cells.map((d) => {
            const info = byDay.get(d.toDateString());
            return h("a", { class: `mcal__day${d.getMonth() !== m.getMonth() ? " other" : ""}${d.toDateString() === today ? " today" : ""}`,
              href: `/calendar#view_name=month&view_start=${iso(d)}`, "aria-label": `${d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}${info ? `, ${info.n} due` : ""}` },
              h("span", {}, String(d.getDate())), info ? h("b", { class: info.late ? "late" : "" }) : null);
          })));
    };
    paint();
    return box;
  }

  // ---------------- home ----------------
  const views = {};

  views.overview = function (ctx) {
    const s = st();
    const all = s.tasks();
    const now = Date.now();
    const open = all.filter((t) => !t.done);
    const overdue = open.filter((t) => t.due && new Date(t.due) < now && K.dayDiff(t.due) < 0);
    const today = open.filter((t) => t.due && K.dayDiff(t.due) === 0);
    const upcoming = open.filter((t) => !t.due || (K.dayDiff(t.due) > 0 && K.dayDiff(t.due) <= 14));
    const done = all.filter((t) => t.done && (!t.due || K.dayDiff(t.due) > -14)).reverse().slice(0, 20);
    if (ctx.params?.customize) { ctx.state.customize = true; ctx.params.customize = null; }
    const state = ctx.state.overview ||= { tab: "today", more: false, month: new Date(new Date().getFullYear(), new Date().getMonth(), 1) };

    const groups = {
      today: [["Overdue", overdue, "late"], ["Today", today, ""]],
      upcoming: [["Tomorrow", upcoming.filter((t) => t.due && K.dayDiff(t.due) === 1), ""],
        ["This week", upcoming.filter((t) => t.due && K.dayDiff(t.due) > 1 && K.dayDiff(t.due) <= 7), ""],
        ["Next week", upcoming.filter((t) => t.due && K.dayDiff(t.due) > 7), ""],
        ["No date", upcoming.filter((t) => !t.due), ""]],
      done: [["Recently done", done, ""]],
    };
    const counts = { today: overdue.length + today.length, upcoming: upcoming.length, done: 0 };

    const list = h("ul", { class: "rows" });
    const ink = h("span", { class: "tabs__ink", "aria-hidden": "true" });
    const tabs = h("div", { class: "tabs ink", role: "tablist", "aria-label": "To-do" });
    const addForm = h("form", { class: "addrow", hidden: true, onsubmit: async (e) => {
      e.preventDefault();
      const title = addForm.elements.title.value.trim();
      if (!title) return addForm.elements.title.focus();
      const due = addForm.elements.due.value;
      await s.addTask({ title, due: due ? new Date(`${due}T23:59`).toISOString() : null, courseId: "" });
      addForm.reset(); addForm.elements.title.focus();
    } },
      h("input", { class: "input", name: "title", placeholder: "Task name", "aria-label": "Task name", autocomplete: "off" }),
      h("input", { class: "input", name: "due", type: "date", "aria-label": "Due date" }),
      h("button", { class: "btn", type: "submit" }, "Add task"),
      h("button", { class: "btn ghost", type: "button", onclick: () => { addForm.hidden = true; addBtn.hidden = false; } }, "Cancel"));
    const addBtn = h("button", { class: "addrow-btn", type: "button", onclick: () => { addForm.hidden = false; addBtn.hidden = true; addForm.elements.title.focus(); } }, K.icon("plus", 16), "Add task");

    const paint = () => {
      tabs.replaceChildren(...[["today", "Today"], ["upcoming", "Upcoming"], ["done", "Done"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(state.tab === k), onclick: () => { if (state.tab !== k) { state.tab = k; state.more = false; paint(); } } },
          l, counts[k] ? h("span", { class: "count" }, String(counts[k])) : null)), ink);
      ctx.slideInk(tabs, ink);
      const out = [];
      for (const [label, rows, tone] of groups[state.tab]) {
        if (!rows.length) continue;
        const cap = label === "Overdue" && !state.more ? 5 : 50;
        out.push(h("li", { class: `group-label${tone ? " " + tone : ""}` }, label, h("span", {}, String(rows.length))));
        const timeOnly = label === "Today" || label === "Tomorrow";
        out.push(...rows.slice(0, cap).map((r) => taskRow(r, ctx, { timeOnly })));
        if (rows.length > cap) out.push(h("li", {}, h("button", { class: "addrow-btn", type: "button", onclick: () => { state.more = true; paint(); } }, K.icon("chevron", 16), `Show ${rows.length - cap} more`)));
      }
      if (!out.length) out.push(h("li", { class: "empty" }, h("strong", {}, state.tab === "done" ? "Nothing checked off yet" : state.tab === "today" ? "Nothing due today" : "Nothing coming up"),
        h("span", {}, state.tab === "today" && upcoming.length ? `${upcoming.length} coming up in the next two weeks.` : "You're all caught up.")));
      list.replaceChildren(...out);
    };
    paint();

    const subParts = [new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })];
    if (today.length) subParts.push(h("b", {}, `${today.length} due today`));
    if (overdue.length) subParts.push(h("span", { class: "late" }, `${overdue.length} overdue`));

    const graded = visibleCourses().map((c) => ({ c, g: s.grade(c.id) })).filter((x) => x.g);
    const anns = s.data.announcements.slice(0, 3);
    const cfg = S();
    list.classList.toggle("cards", cfg.todoStyle === "cards");

    const build = {
      todo: () => h("section", { class: "hs-todo", "aria-label": "To-do" }, tabs, s.status === "loading" ? skeletonRows() : list, state.tab !== "done" ? [addBtn, addForm] : null),
      progress: () => weekPlan(ctx, state, all),
      quicknote: () => quickNoteCard(ctx),
      gpatrend: (wide) => gpaTrendCard(ctx, wide && (L.side.length || custom ? [620, 170] : [940, 200])),
      termgoal: () => termGoalCard(ctx, state),
      calendar: () => miniCalendar(state, all),
      grades: () => graded.length ? h("section", { class: "card", "aria-label": "Grades" },
        h("div", { class: "card__head" }, h("h3", {}, "Grades"), h("button", { class: "linkbtn", type: "button", onclick: () => ctx.go("grades") }, "All grades", K.icon("chevron", 14))),
        h("div", { class: "card__body" }, ...graded.map(({ c, g }) => {
          const letter = letterOf(g.pct);
          return h("button", { class: "gl", type: "button", onclick: () => ctx.go("grades", { course: c.id }) },
            h("div", { class: "gl__row" }, dot(c.id), h("span", {}, s.short(c.id)), h("b", {}, letter), h("em", {}, `${g.pct.toFixed(1)}%`)));
        }))) : null,
      announcements: () => anns.length ? h("section", { class: "card", "aria-label": "Announcements" },
        h("div", { class: "card__head" }, h("h3", {}, "Announcements")),
        h("div", { class: "card__body" }, ...anns.map((a) => {
          const cid = (a.context_code || "").replace("course_", "");
          return h("a", { class: "announce", href: a.html_url },
            h("strong", {}, a.title),
            h("span", { class: "row__meta" }, dot(cid), s.short(cid), h("span", { class: "sep" }, "·"), new Date(a.posted_at || a.created_at).toLocaleDateString([], { month: "short", day: "numeric" })));
        }))) : null,
      focus: () => focusCard(ctx),
      notes: () => notesCard(ctx),
    };
    const L = homeLayout();
    const custom = !!ctx.state.customize;
    const save = (next) => Commons.save({ homeLayout: next });
    const without = (id) => ({ main: L.main.filter((x) => x !== id), side: L.side.filter((x) => x !== id), wide: L.wide });
    const move = (id, col, idx) => {
      const next = without(id);
      next[col].splice(Math.max(0, Math.min(idx, next[col].length)), 0, id);
      save(next);
    };
    const hide = (id) => save(without(id));
    const setWide = (id, on) => save({ ...L, wide: on ? [...L.wide, id] : L.wide.filter((x) => x !== id) });
    const iconBtn = (ic, label, disabled, fn) => h("button", { class: "iconbtn", type: "button", "aria-label": label, title: label, disabled: disabled || null, onclick: fn }, K.icon(ic, 15));
    const nothing = { grades: !graded.length, announcements: !anns.length };
    const wrap = (id, col, i, len, full) => {
      let el = build[id](col === "main" && full);
      if (!custom) { if (full) el?.classList.add("full"); return el; }
      if (!el) el = h("div", { class: "card hs__empty" }, "Nothing to show here right now");
      const other = col === "main" ? "side" : "main";
      const name = SECTION_NAMES[id];
      return h("div", { class: `hs${full ? " full" : ""}`, draggable: "true", "data-id": id },
        h("div", { class: "hs__bar" },
          h("span", { class: "hs__grip", "aria-hidden": "true" }, K.icon("grip", 14)), h("strong", {}, name),
          h("span", { class: "hs__acts" },
            iconBtn("up", `Move ${name} earlier`, i === 0, () => move(id, col, i - 1)),
            iconBtn("down", `Move ${name} later`, i === len - 1, () => move(id, col, i + 1)),
            col === "main" && id !== "todo" && (!full || L.wide.includes(id)) ? iconBtn(full ? "narrow" : "widen", full ? `Make ${name} half width` : `Make ${name} full width`, false, () => setWide(id, !full)) : null,
            h("button", { class: "hs__to", type: "button", title: other === "main" ? `Move ${name} under your to-do` : `Move ${name} to the side`, onclick: () => move(id, other, 99) }, K.icon("swap", 14), other === "main" ? "To main" : "To side"),
            iconBtn("eyeOff", `Hide ${name}`, false, () => hide(id)))),
        el);
    };
    const column = (col, tag, cls) => {
      const ids = custom ? L[col] : L[col].filter((id) => !nothing[id]);
      const full = col === "main" ? fullWidth(ids, L.wide) : new Set();
      const el = h(tag, { class: `${cls} hcol`, "data-col": col, "aria-label": col === "side" ? "At a glance" : null },
        ...ids.map((id, i, arr) => wrap(id, col, i, arr.length, full.has(id))),
        custom ? h("div", { class: "hs__zone", "aria-hidden": "true" }, col === "main" ? "Drop here to put it under your to-do" : "Drop here for the side column") : null);
      if (custom) dragColumn(el, col, L, move);
      return el;
    };
    const mainCol = column("main", "div", "stack");
    const sideCol = column("side", "aside", "stack");
    const solo = !custom && (!L.main.length || !L.side.length);
    const hidden = Object.keys(SECTION_NAMES).filter((id) => !L.main.includes(id) && !L.side.includes(id));

    return h("div", { class: `page${custom ? " customizing" : ""}` },
      statusBanner(),
      h("div", { class: "hero" }, h("div", {},
        cfg.showGreeting === false ? null : h("h1", {}, `${K.greeting()}, ${s.firstName()}`),
        h("p", { class: "sub" }, ...subParts.flatMap((p, i) => (i ? [h("span", { class: "dotsep", "aria-hidden": "true" }, "·"), p] : [p])))),
        h("button", { class: `btn ${custom ? "" : "ghost"} small`, type: "button", "aria-pressed": String(custom), onclick: () => { ctx.state.customize = !custom; ctx.render(); } },
          K.icon(custom ? "check" : "layout", 15), custom ? "Done" : "Customize")),
      custom ? h("div", { class: "hs__tray" },
        h("span", { class: "hs__hint" }, "Drag any section anywhere, including under your to-do. Added sections start there."),
        hidden.length ? h("span", { class: "hs__hidden" }, h("span", { class: "muted" }, "Add:"), ...hidden.map((id) => h("button", { class: "chip", type: "button", onclick: () => move(id, "main", id === "todo" ? 0 : 99) }, K.icon("plus", 13), SECTION_NAMES[id]))) : null,
        h("button", { class: "linkbtn", type: "button", onclick: () => save(CommonsSettings.DEFAULTS.homeLayout) }, "Reset layout")) : null,
      h("div", { class: `grid-main${solo ? " solo" : ""}` }, L.main.length || custom ? mainCol : null, L.side.length || custom ? sideCol : null));
  };

  // ---------------- home sections ----------------
  const SECTION_NAMES = { todo: "To-do", progress: "This week", calendar: "Calendar", grades: "Grades", announcements: "Announcements", quicknote: "Quick note", gpatrend: "GPA trend", termgoal: "Term goal", focus: "Focus timer", notes: "Recent notes" };
  function homeLayout() {
    const raw = S().homeLayout || CommonsSettings.DEFAULTS.homeLayout;
    const seen = new Set();
    const clean = (a) => (Array.isArray(a) ? a : []).filter((id) => SECTION_NAMES[id] && !seen.has(id) && seen.add(id));
    return { main: clean(raw.main), side: clean(raw.side), wide: (Array.isArray(raw.wide) ? raw.wide : []).filter((id) => SECTION_NAMES[id]) };
  }
  // In the main column sections sit two to a row. The to-do, anything set wide, and one left without a partner take the full row.
  function fullWidth(ids, wide) {
    const full = new Set();
    let open = null;
    for (const id of ids) {
      if (id === "todo" || wide.includes(id)) { if (open) full.add(open); open = null; full.add(id); }
      else open = open ? null : id;
    }
    if (open) full.add(open);
    return full;
  }
  // Native drag and drop. A line marks where the section lands; nothing shifts while dragging.
  let dragId = null;
  function dragColumn(col, name, L, move) {
    const clear = () => col.getRootNode().querySelectorAll(".drop-x, .drop-y, .hs__zone.on").forEach((d) => d.classList.remove("drop-x", "drop-y", "on"));
    const target = (e) => [...col.querySelectorAll(":scope > .hs")].filter((c) => c.dataset.id !== dragId).find((c) => {
      const r = c.getBoundingClientRect();
      if (e.clientY < r.top) return true;
      const half = r.width < col.clientWidth * 0.7;
      return half ? e.clientY < r.bottom && e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
    });
    col.addEventListener("dragstart", (e) => {
      const card = e.target.closest?.(".hs");
      if (!card) return;
      dragId = card.dataset.id;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", dragId);
      requestAnimationFrame(() => card.classList.add("dragging"));
    });
    col.addEventListener("dragend", (e) => { e.target.closest?.(".hs")?.classList.remove("dragging"); clear(); dragId = null; });
    col.addEventListener("dragover", (e) => {
      if (!dragId) return;
      e.preventDefault();
      const before = target(e);
      clear();
      if (before) before.classList.add(before.getBoundingClientRect().width < col.clientWidth * 0.7 ? "drop-x" : "drop-y");
      else col.querySelector(".hs__zone")?.classList.add("on");
    });
    col.addEventListener("drop", (e) => {
      if (!dragId) return;
      e.preventDefault();
      const before = target(e);
      const rest = L[name].filter((x) => x !== dragId);
      clear();
      move(dragId, name, before ? rest.indexOf(before.dataset.id) : rest.length);
      dragId = null;
    });
  }

  // This week: a day strip that shows how heavy each day is, and that day's work underneath to check off.
  function weekPlan(ctx, state, all) {
    const s = st();
    const today = K.startOfDay(new Date());
    const off = state.wOff || 0;
    const start = new Date(today); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + off * 7); // Monday
    const days = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
    const end = new Date(days[6]); end.setDate(end.getDate() + 1);
    const inWeek = all.filter((t) => t.due && new Date(t.due) >= start && new Date(t.due) < end);
    const dayOf = (t) => Math.floor((K.startOfDay(t.due) - start) / 864e5);
    const perDay = days.map((_, i) => inWeek.filter((t) => dayOf(t) === i).sort((a, b) => new Date(a.due) - new Date(b.due)));
    const todayIdx = days.findIndex((d) => +d === +today);
    let sel = state.wDay ?? (todayIdx >= 0 ? todayIdx : perDay.findIndex((d) => d.length) );
    if (sel < 0) sel = 0;
    const done = inWeek.filter((t) => t.done).length, total = inWeek.length;
    const openCounts = perDay.map((d) => d.filter((t) => !t.done).length);
    const busiest = Math.max(...openCounts);
    const fmt = (d) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    const set = (patch) => { Object.assign(state, patch); ctx.render(); };

    const strip = h("div", { class: "wk__days", role: "tablist", "aria-label": "Days" }, ...days.map((d, i) => {
      const list = perDay[i];
      const heavy = openCounts[i] >= 3;
      return h("button", { type: "button", role: "tab", class: `wk__day${i === todayIdx ? " today" : ""}${heavy ? " heavy" : ""}${d < today ? " past" : ""}`, "aria-selected": String(i === sel),
        "aria-label": `${d.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}: ${openCounts[i]} open, ${list.length - openCounts[i]} done`, onclick: () => set({ wDay: i }) },
        h("span", { class: "wk__dow" }, d.toLocaleDateString([], { weekday: "narrow" })),
        h("span", { class: "wk__num" }, String(d.getDate())),
        h("span", { class: "wk__load", "aria-hidden": "true" }, ...list.slice(0, 5).map((t) => h("i", { class: t.done ? "done" : "", style: { "--dot": t.courseId ? s.color(t.courseId) : "var(--c-muted)" } }))));
    }));

    const items = perDay[sel] || [];
    const row = (t) => {
      const btn = h("button", { class: "check", type: "button", role: "checkbox", "aria-checked": String(!!t.done), "aria-label": `${t.title}: mark ${t.done ? "not done" : "done"}` }, checkMark());
      const li = h("li", { class: `wk__item${t.done ? " done" : ""}` }, btn,
        h(t.url ? "a" : "span", { class: "wk__title", ...(t.url ? { href: t.url } : {}) }, t.title),
        h("span", { class: "wk__meta" }, t.courseId ? dot(t.courseId) : null, h("span", {}, t.courseId ? s.short(t.courseId) : "My task"), h("span", { class: "sep" }, "·"), K.time(t.due)));
      btn.addEventListener("click", () => {
        const now = !t.done;
        btn.setAttribute("aria-checked", String(now)); li.classList.toggle("done", now);
        window.gsap?.fromTo(btn, { scale: 0.75 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
        s.setDone(t, now).then(() => ctx.render()).catch(() => {});
      });
      return li;
    };
    const dayName = sel === todayIdx ? "Today" : days[sel].toLocaleDateString([], { weekday: "long" });
    const left = openCounts.reduce((a, b) => a + b, 0);
    const busyIdx = busiest >= 2 ? openCounts.indexOf(busiest) : -1;

    return h("section", { class: "card wk", "aria-label": "This week" },
      h("div", { class: "card__head" },
        h("h3", {}, off === 0 ? "This week" : off === 1 ? "Next week" : off === -1 ? "Last week" : `Week of ${fmt(start)}`),
        h("span", { class: "wk__nav" },
          h("button", { class: "iconbtn", type: "button", "aria-label": "Previous week", onclick: () => set({ wOff: off - 1, wDay: null }) }, K.icon("left", 15)),
          off ? h("button", { class: "linkbtn", type: "button", onclick: () => set({ wOff: 0, wDay: null }) }, "Today") : null,
          h("button", { class: "iconbtn", type: "button", "aria-label": "Next week", onclick: () => set({ wOff: off + 1, wDay: null }) }, K.icon("chevron", 15)))),
      strip,
      h("div", { class: "wk__list" },
        h("div", { class: "wk__label" }, h("strong", {}, dayName), h("span", {}, items.length ? `${items.filter((t) => !t.done).length} left` : "")),
        items.length ? h("ul", {}, ...items.map(row)) : h("p", { class: "wk__empty" }, sel < todayIdx && off === 0 ? "Nothing was due." : "Nothing due. A good day to get ahead.")),
      h("div", { class: "wk__foot" },
        h("div", { class: "wk__bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(done), "aria-label": "Done this week" }, h("i", { style: { width: total ? `${(done / total) * 100}%` : "0" } })),
        h("span", {}, total ? `${done} of ${total} done` : "Nothing due this week",
          left && busyIdx >= 0 ? h("span", { class: "muted" }, ` · busiest ${days[busyIdx].toLocaleDateString([], { weekday: "short" })}`) : null)));
  }

  // Quick note: a scratchpad that saves as you type; keep it as a real note when it's worth it.
  function quickNoteCard(ctx) {
    const ta = h("textarea", { class: "qn__text", placeholder: "Write a quick note…", "aria-label": "Quick note", rows: 5 });
    ta.value = S().quickNote || "";
    const status = h("span", { class: "muted small" });
    let t;
    ta.addEventListener("input", () => { clearTimeout(t); status.textContent = ""; t = setTimeout(() => Commons.save({ quickNote: ta.value }).then(() => { status.textContent = "Saved"; }), 400); });
    const keep = () => {
      const body = ta.value.trim();
      if (!body) return ta.focus();
      const first = body.split("\n")[0].slice(0, 60);
      const note = { id: `n${Date.now().toString(36)}`, title: first, body, courseId: "", updated: Date.now() };
      Commons.save({ notesList: [note, ...(S().notesList || [])], quickNote: "" }).then(() => { ta.value = ""; ctx.toast("Saved to Notes", { label: "Open", run: () => ctx.go("notes") }); });
    };
    return h("section", { class: "card qn", "aria-label": "Quick note" },
      h("div", { class: "card__head" }, h("h3", {}, K.icon("notes", 15), "Quick note"), status),
      h("div", { class: "card__body" }, ta,
        h("div", { class: "qn__foot" }, h("button", { class: "linkbtn", type: "button", onclick: keep }, K.icon("plus", 13), "Keep in Notes"))));
  }

  function focusCard(ctx) {
    const F = ctx.focus;
    const f = F.get();
    const running = F.running();
    const MODE = { focus: "Focus", short: "Short break", long: "Long break" };
    return h("section", { class: "card fcard", "aria-label": "Focus timer" },
      h("div", { class: "card__head" }, h("h3", {}, "Focus"), h("button", { class: "linkbtn", type: "button", onclick: () => ctx.go("focus") }, "Open", K.icon("chevron", 14))),
      h("div", { class: "fcard__body" },
        h("div", {}, h("strong", { class: running ? "fcard__time focus-time" : "fcard__time" }, F.clock(F.remaining())), h("span", { class: "muted small" }, `${(f.mode === "focus" && focusTarget(f.task)?.title) || MODE[f.mode] || "Focus"} · ${f.done || 0} done today`)),
        h("button", { class: "btn", type: "button", onclick: () => { running ? F.pause() : F.start(); ctx.render(); } }, K.icon(running ? "pause" : "play", 15), running ? "Pause" : "Start")));
  }

  function notesCard(ctx) {
    const notes = [...(S().notesList || [])].sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
    return h("section", { class: "card", "aria-label": "Recent notes" },
      h("div", { class: "card__head" }, h("h3", {}, "Notes"), h("button", { class: "linkbtn", type: "button", onclick: () => ctx.go("notes") }, "All notes", K.icon("chevron", 14))),
      h("div", { class: "card__body" }, notes.length ? notes.map((n) => h("button", { class: "announce", type: "button", onclick: () => ctx.go("notes") },
        h("strong", {}, n.title || "Untitled"), h("span", { class: "row__meta" }, (n.body || "").slice(0, 70) || "Empty note")))
        : h("p", { class: "muted small", style: { padding: "4px 0" } }, "No notes yet.")));
  }

  // ---------------- Grades: what-if + goal per course, and GPA ----------------
  const wiCache = new Map(); // courseId -> Promise<{ groups, weighted }>
  function loadCourseGrades(cid) {
    if (!wiCache.has(cid)) {
      wiCache.set(cid, Promise.all([CanvasAPI.assignmentGroups(cid), CanvasAPI.request(`/courses/${cid}`)])
        .then(([groups, course]) => ({ groups: groups || [], weighted: !!course?.apply_assignment_group_weights }))
        .catch((e) => { wiCache.delete(cid); throw e; }));
    }
    return wiCache.get(cid);
  }
  const fmtPct = (n) => (n == null ? "–" : `${n.toFixed(1)}%`);
  const letterOf = (n) => (n == null ? "" : Commons.letterFor(n, S().gpaScale)?.letter || "");

  function whatIfPanel(cid, state) {
    const G = window.CommonsGrades;
    const s = st();
    const ov = (state.overrides[cid] ||= {});
    const box = h("section", { class: "card wi__panel", "aria-label": `What-if for ${s.short(cid)}` },
      h("div", { class: "card__body" }, ...[...Array(5)].map(() => h("div", { class: "skeleton", style: { height: "28px", margin: "8px 0" } }))));
    loadCourseGrades(cid).then(({ groups, weighted }) => {
      if (!box.isConnected && box.parentNode == null) return;
      const real = G.totalScore(groups, weighted);
      const nowEl = h("strong", { class: "wi__big" });
      const nowSub = h("span", { class: "wi__sub" });
      const projEl = h("strong", { class: "wi__big" });
      const projSub = h("span", { class: "wi__sub" });
      const goalIn = h("input", { class: "input wi__goal", type: "number", min: 0, max: 150, step: 0.5, placeholder: "90", value: state.goal[cid] ?? S().gradeGoals?.[cid] ?? "", "aria-label": "Goal percent" });
      const goalOut = h("p", { class: "wi__answer", role: "status" });
      const reset = h("button", { class: "linkbtn", type: "button", hidden: true, onclick: () => {
        for (const k of Object.keys(ov)) delete ov[k];
        box.querySelectorAll(".wi__score").forEach((i) => { i.value = ""; i.closest(".wi__row").classList.remove("edited"); });
        groupEls.forEach((f) => f()); paint();
      } }, "Clear changes");
      const paint = () => {
        const t = G.totalScore(groups, weighted, ov);
        const edited = Object.keys(ov).length > 0;
        nowEl.textContent = fmtPct(real); nowSub.textContent = letterOf(real) || "No grades yet";
        projEl.textContent = edited ? fmtPct(t) : "–";
        const diff = edited && t != null && real != null ? t - real : 0;
        projSub.textContent = edited ? `${letterOf(t)}${Math.abs(diff) > 0.005 ? `  ${diff > 0 ? "+" : ""}${diff.toFixed(1)}` : ""}` : "Type scores below";
        projSub.className = `wi__sub${diff > 0.005 ? " up" : diff < -0.005 ? " down" : ""}`;
        reset.hidden = !edited;
        const target = Number(goalIn.value);
        state.goal[cid] = goalIn.value;
        if (!goalIn.value) { goalOut.textContent = "Set a goal to see what you need on the work that's left."; goalOut.className = "wi__answer"; return; }
        const r = G.neededFor(Commons.reaches(target), groups, weighted, ov);
        goalOut.className = `wi__answer ${r.impossible ? "bad" : "good"}`;
        goalOut.textContent = r.none ? (edited ? (Commons.roundPct(t) >= target ? `With these scores you'd reach ${target}%.` : `With these scores you'd finish at ${fmtPct(t)}, short of ${target}%.`) : "Everything is graded, so this one is locked in.")
          : r.impossible ? `Out of reach: even 100% on the ${r.count} assignments left won't get you to ${target}%.`
          : r.pct === 0 ? `You've already locked in ${target}%.`
          : `Average ${r.pct.toFixed(1)}% on the ${r.count} assignment${r.count === 1 ? "" : "s"} left.`;
      };
      let gt;
      goalIn.addEventListener("input", () => { paint(); clearTimeout(gt); gt = setTimeout(() => { const g = { ...S().gradeGoals }; if (goalIn.value) g[cid] = Number(goalIn.value); else delete g[cid]; Commons.save({ gradeGoals: g }); }, 500); });

      const groupEls = [];
      const groupsBox = h("div", { class: "wi__groups" });
      for (const g of groups) {
        const items = (g.assignments || []).filter((a) => !a.omit_from_final_grade);
        if (!items.length) continue;
        const gp = h("span", { class: "wi__gpct" });
        const upd = () => { gp.textContent = fmtPct(G.totalScore([g], false, ov)); };
        groupEls.push(upd); upd();
        groupsBox.append(h("div", { class: "wi__group" },
          h("div", { class: "wi__ghead" }, h("strong", {}, g.name), weighted && g.group_weight ? h("span", { class: "muted" }, `${g.group_weight}% of grade`) : null, gp),
          h("ul", { class: "wi__rows" }, ...items.map((a) => {
            const sub = a.submission || {};
            const graded = sub.score != null;
            const input = h("input", { class: "input wi__score", type: "number", step: "any", min: 0, inputmode: "decimal",
              placeholder: sub.excused ? "Ex" : graded ? String(+Number(sub.score).toFixed(2)) : "–", value: ov[a.id] ?? "", disabled: !!sub.excused,
              "aria-label": `What-if score for ${a.name}, out of ${a.points_possible ?? 0}` });
            const li = h("li", { class: `wi__row${a.id in ov ? " edited" : ""}${graded ? "" : " ungraded"}` },
              h("a", { href: a.html_url, class: "wi__name" }, a.name),
              h("span", { class: "wi__state" }, sub.excused ? "Excused" : graded ? "" : "Not graded"),
              h("span", { class: "wi__out" }, input, h("span", {}, `/ ${a.points_possible ?? 0}`)));
            input.addEventListener("input", () => {
              if (input.value === "") delete ov[a.id]; else ov[a.id] = Number(input.value);
              delete state.pct[cid]; // assignment scores replace a grade typed on the overview
              li.classList.toggle("edited", input.value !== "");
              upd(); paint();
            });
            return li;
          }))));
      }
      paint();
      box.replaceChildren(
        h("div", { class: "card__head" }, h("h3", {}, dot(cid), s.short(cid)), h("a", { class: "linkbtn", href: `/courses/${cid}/grades` }, "Canvas grades", K.icon("external", 13))),
        h("div", { class: "wi__summary" },
          h("div", { class: "wi__stat" }, h("span", {}, "Now"), nowEl, nowSub),
          h("div", { class: "wi__stat" }, h("span", {}, "What-if"), projEl, projSub),
          h("label", { class: "wi__stat wi__goalbox" }, h("span", {}, "Goal"), h("span", { class: "wi__goalin" }, goalIn, "%"), goalOut)),
        h("div", { class: "wi__hint" }, h("span", {}, `Type any score to try it. ${weighted ? "Category weights" : "Total points"} count like Canvas; nothing is sent.`), reset),
        groupsBox.childNodes.length ? groupsBox : h("p", { class: "empty" }, "No assignments in this course yet."));
    }).catch(() => {
      box.replaceChildren(h("div", { class: "banner error" }, h("span", { style: { flex: 1 } }, "Couldn't load this course's assignments."),
        h("a", { class: "btn small ghost", href: `/courses/${cid}/grades` }, "Open in Canvas")));
    });
    return box;
  }

  function gpaRows() {
    const s = st(), G = window.CommonsGrades;
    const cfg = S();
    return visibleCourses().map((c) => {
      const id = String(c.id), g = s.grade(id);
      const l = g ? Commons.letterFor(g.pct, cfg.gpaScale) : null;
      return { id, name: s.short(id), pct: g?.pct ?? null, letter: l?.letter, points: g ? l?.points : null,
        weight: G.levelOf(c.name, c.original_name, c.course_code, cfg.cardNicknames?.[id]), credits: G.creditsOf(cfg, id) };
    });
  }

  function gpaPanel() {
    const G = window.CommonsGrades;
    const rows = gpaRows();
    const stats = h("div", { class: "stat-row" });
    const paintStats = () => {
      const r = window.CommonsGrades.computeGpa(rows, { ...S(), gpaPrior: {} });
      const g = gpaSummary();
      const f = (n) => (n == null ? "—" : n.toFixed(2));
      stats.replaceChildren(
        h("div", { class: "stat" }, h("span", {}, "Unweighted, this term"), h("strong", {}, f(r.unweighted))),
        h("div", { class: "stat" }, h("span", {}, "Weighted, this term"), h("strong", {}, f(r.gpa))),
        h("div", { class: "stat stat--split" }, h("span", {}, "Cumulative"),
          h("div", {}, h("strong", {}, f(g.w.cumulative)), h("span", {}, "Weighted")),
          h("div", {}, h("strong", {}, f(g.uw.cumulative)), h("span", {}, "Unweighted"))));
    };
    paintStats();
    const termsBox = h("div", { class: "terms" });
    const paintTerms = () => {
      const terms = gpaSummary().terms;
      const save = (next) => Commons.save({ gpaTerms: next }).then(() => { paintTerms(); paintStats(); });
      termsBox.replaceChildren(
        h("table", { class: "table" },
          h("thead", {}, h("tr", {}, h("th", {}, "Term"), h("th", {}, "Weighted"), h("th", {}, "Unweighted"), h("th", {}, "Credits"), h("th", {}, ""))),
          h("tbody", {}, ...terms.map((t, i) => {
            const live = t.auto && !t.final;
            const inp = (key, attrs) => {
              const el = h("input", { class: "input", value: t[key] ?? "", ...attrs });
              el.addEventListener("change", () => { const next = terms.map((x) => ({ ...x })); next[i][key] = attrs.type === "number" ? (el.value === "" ? null : Math.max(0, Math.min(attrs.max ?? Infinity, Number(el.value)))) : el.value.trim() || t.name; save(next); });
              return el;
            };
            return h("tr", {},
              h("td", {}, inp("name", { type: "text", "aria-label": "Term name", style: { width: "100%" } })),
              ...[["weighted", "w", 5], ["gpa", "uw", 4]].map(([key, view, max]) => {
                const v = termGpa(t, view);
                return h("td", {}, live ? h("strong", {}, v == null ? "—" : v.toFixed(2))
                  : inp(key, { type: "number", min: 0, max, step: 0.01, placeholder: v == null ? "" : v.toFixed(2), style: { width: "80px" }, "aria-label": `${t.name} ${view === "w" ? "weighted" : "unweighted"} GPA` }));
              }),
              h("td", {}, live ? String(t.credits) : inp("credits", { type: "number", min: 0, step: 0.5, style: { width: "80px" }, "aria-label": `${t.name} credits` })),
              h("td", { class: "terms__state" }, live ? h("span", { class: "muted small" }, "This term, updates itself")
                : h("button", { class: "iconbtn", type: "button", "aria-label": `Remove ${t.name}`, onclick: () => save(terms.filter((_, j) => j !== i)) }, K.icon("trash", 15))));
          }))),
        h("button", { class: "addrow-btn", type: "button", onclick: () => {
          const name = `Past term ${terms.filter((t) => !t.auto).length + 1}`;
          const cur = terms.findIndex((t) => t.auto && !t.final);
          const next = [...terms]; next.splice(cur < 0 ? next.length : cur, 0, { id: `m${Date.now().toString(36)}`, name, gpa: null, weighted: null, credits: 6, final: true });
          save(next);
        } }, K.icon("plus", 16), "Add a past term"));
    };
    paintTerms();
    return h("div", { class: "gpa" },
      stats,
      h("section", { class: "card", "aria-label": "Courses" },
        h("table", { class: "table" },
          h("thead", {}, h("tr", {}, h("th", {}, "Course"), h("th", {}, "Grade"), h("th", {}, "Level"), h("th", {}, "Points"), h("th", {}, "Credits"))),
          h("tbody", {}, ...rows.map((r) => {
            const credits = h("input", { class: "input", type: "number", min: 0, max: 10, step: 0.5, value: r.credits, style: { width: "72px" }, "aria-label": `${r.name} credits` });
            credits.addEventListener("change", () => { r.credits = Number(credits.value) || 0; G.saveCredits(r.id, r.credits).then(paintStats); row.classList.toggle("off", !r.credits); });
            const adv = r.weight !== "regular";
            const row = h("tr", { class: r.credits ? "" : "off" },
              h("td", {}, h("a", { class: "gpa-course", href: `/courses/${r.id}/grades` }, dot(r.id), r.name)),
              h("td", {}, r.pct == null ? h("span", { class: "muted" }, "—") : h("strong", {}, `${r.letter || ""} ${r.pct.toFixed(1)}%`)),
              h("td", {}, h("span", { class: `lvl${adv ? " adv" : ""}`, title: adv ? "A 5, B 4, C 3, D 1, F 0" : "A 4, B 3, C 2, D 1, F 0" }, G.LEVELS[r.weight]), h("span", { class: "muted small" }, adv ? "5.0 scale" : "4.0 scale")),
              h("td", {}, r.points == null ? h("span", { class: "muted" }, "—") : G.pointsOn(r.points, r.weight).toFixed(1)),
              h("td", {}, credits));
            return row;
          }))),
        h("p", { class: "gpa__note" }, "Classes with Honors, AP or IB in their name use the 5.0 scale. Set credits to 0 to leave a class out.")),
      h("section", { class: "card" }, h("div", { class: "card__head" }, h("h3", {}, "Terms"), h("span", { class: "muted small" }, "Each term is saved as it ends; cumulative GPA adds them up by credits.")), termsBox));
  }



  // ---------------- GPA across terms ----------------
  // Each term's GPA is recorded while it runs; once a new term starts (or its end date passes) the old one is locked in,
  // and the cumulative GPA is every term weighted by credits.
  function termOf(courses) {
    const counts = new Map();
    for (const c of courses) {
      const t = c.term;
      if (!t?.name || /default/i.test(t.name)) continue;
      const k = String(t.id ?? t.name);
      const e = counts.get(k) || { id: k, name: t.name, end: t.end_at || null, n: 0 };
      e.n++; counts.set(k, e);
    }
    const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
    if (best) return best;
    const d = new Date(), y = d.getFullYear(), m = d.getMonth();
    const name = m >= 7 ? `Fall ${y}` : m <= 4 ? `Spring ${y}` : `Summer ${y}`;
    return { id: name, name, end: null };
  }
  // A term's weighted ("w") or unweighted ("uw") GPA. A past term with only one of them filled in uses it for both.
  function termGpa(t, view) {
    const v = view === "w" ? t.weighted ?? t.gpa : t.gpa ?? t.weighted;
    return v == null || v === "" || !Number.isFinite(Number(v)) ? null : Math.min(view === "w" ? 5 : 4, Number(v));
  }
  const round2 = (n) => (n == null ? null : Math.round(n * 100) / 100);
  function syncTerms() {
    const cfg = S();
    let terms = (cfg.gpaTerms || []).map((t) => ({ ...t }));
    let changed = false;
    const prior = cfg.gpaPrior || {};
    if ((Number(prior.credits) || 0) > 0 && !terms.some((t) => t.id === "prior")) {
      terms.unshift({ id: "prior", name: "Earlier terms", gpa: Number(prior.gpa) || 0, weighted: null, credits: Number(prior.credits), final: true });
      changed = true;
    }
    const r = window.CommonsGrades.computeGpa(gpaRows(), { ...cfg, gpaPrior: {} });
    if (r.gpa != null && st().status === "ready") {
      const info = termOf(visibleCourses());
      const entry = { id: info.id, name: info.name, gpa: round2(r.unweighted), weighted: round2(r.gpa), credits: r.credits, auto: true, end: info.end };
      const i = terms.findIndex((t) => t.id === info.id);
      if (i < 0) {
        terms = terms.map((t) => (t.auto && !t.final ? { ...t, final: true } : t));
        terms.push(entry); changed = true;
      } else if (!terms[i].final) {
        const o = terms[i];
        if (o.gpa !== entry.gpa || o.weighted !== entry.weighted || o.credits !== entry.credits || o.name !== entry.name || o.end !== entry.end) { terms[i] = { ...o, ...entry }; changed = true; }
        if (entry.end && Date.parse(entry.end) < Date.now()) { terms[i].final = true; changed = true; }
      }
    }
    if (changed) {
      const patch = { gpaTerms: terms };
      if ((Number(prior.credits) || 0) > 0) patch.gpaPrior = { gpa: 0, credits: 0 };
      Commons.save(patch);
    }
    return terms;
  }
  function gpaSummary() {
    const terms = syncTerms();
    const current = terms.find((t) => t.auto && !t.final) || null;
    return { terms, current, w: totalTerms(terms, "w", current), uw: totalTerms(terms, "uw", current) };
  }
  // Cumulative GPA for a list of terms, and the running line behind it.
  function totalTerms(terms, view, current) {
    let sum = 0, credits = 0;
    const trend = [];
    for (const t of terms) {
      const cr = Number(t.credits) || 0, gpa = termGpa(t, view);
      if (!cr || gpa == null) continue;
      sum += gpa * cr; credits += cr;
      trend.push({ name: t.name, term: gpa, cum: sum / credits, current: t === current });
    }
    return { cumulative: credits ? sum / credits : null, credits, trend };
  }

  const cumulativeText = (g) => `${g.w.cumulative.toFixed(2)} W · ${g.uw.cumulative.toFixed(2)} UW`;
  // The goal is an unweighted GPA, so its line only shows on the unweighted trend.
  const gpaGoal = () => Math.min(4, Number(S().gpaGoal) || 0);

  function gpaTrendChart(ctx, summary, W = 320, H = 132) {
    const view = S().gpaView === "w" ? "w" : "uw";
    const { trend } = summary[view];
    const goal = view === "uw" ? gpaGoal() : 0;
    if (!trend.length) return h("div", { class: "spark spark--empty" }, "Your trend starts once a class has a grade");
    const L = 14, R = W - 14, T = 22, B = H - 14;
    const vals = trend.flatMap((p) => [p.term, p.cum]).concat(goal ? [goal] : []);
    let lo = Math.max(0, Math.min(...vals) - 0.4), hi = Math.min(5.2, Math.max(...vals) + 0.25);
    if (hi - lo < 1) lo = Math.max(0, hi - 1);
    const x = (i) => (trend.length === 1 ? (L + R) / 2 : L + (i / (trend.length - 1)) * (R - L));
    const y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
    const line = (key) => trend.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(" ");
    const parts = [];
    if (goal) {
      parts.push(K.svg("line", { x1: L, x2: R, y1: y(goal), y2: y(goal), class: "gt__goal" }));
      parts.push(K.svg("text", { x: R, y: y(goal) - 6, class: "gt__goaltext", "text-anchor": "end" }, `Goal ${goal.toFixed(goal % 1 ? 2 : 1)}`));
    }
    if (trend.length > 1) {
      parts.push(K.svg("path", { d: line("cum"), class: "gt__cum" }));
      parts.push(K.svg("path", { d: line("term"), class: "gt__term" }));
    }
    trend.forEach((p, i) => {
      parts.push(K.svg("circle", { cx: x(i), cy: y(p.term), r: p.current ? 5 : 4, class: `gt__dot${p.current ? " now" : ""}` }));
      parts.push(K.svg("text", { x: x(i), y: y(p.term) - 10, class: "gt__val", "text-anchor": "middle" }, p.term.toFixed(2)));
    });
    return h("div", { class: "gt" },
      K.svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${view === "w" ? "Weighted" : "Unweighted"} GPA by term: ${trend.map((p) => `${p.name} ${p.term.toFixed(2)}`).join(", ")}` }, parts),
      h("div", { class: "gt__axis", style: { justifyContent: trend.length === 1 ? "center" : "space-between" } }, ...trend.map((p) => h("span", {}, p.current ? `${p.name} (now)` : p.name))),
      h("div", { class: "gt__legend" },
        h("span", {}, h("i", { class: "term" }), "Term"), trend.length > 1 ? h("span", {}, h("i", { class: "cum" }), "Cumulative") : null,
        trend.length === 1 ? h("span", { class: "muted" }, "Your trend grows as each term ends.") : null,
        h("div", { class: "seg small", role: "radiogroup", "aria-label": "GPA shown" }, ...[["uw", "Unweighted"], ["w", "Weighted"]].map(([k, l]) =>
          h("button", { type: "button", role: "radio", "aria-checked": String(view === k), onclick: () => Commons.save({ gpaView: k }).then(() => ctx.render()) }, l)))));
  }

  function gpaTrendCard(ctx, size) {
    const g = gpaSummary();
    return h("section", { class: "card", "aria-label": "GPA trend" },
      h("div", { class: "card__head" }, h("h3", {}, "GPA trend"),
        h("button", { class: "linkbtn", type: "button", onclick: () => ctx.go("grades", { tab: "gpa" }) }, g.w.cumulative != null ? cumulativeText(g) : "Add terms", K.icon("chevron", 14))),
      h("div", { class: "card__body" }, gpaTrendChart(ctx, g, ...(size || []))));
  }

  // Term goal: the unweighted GPA you're aiming for this term, how close you are, and the smallest grade bumps that get you there.
  function termGoalCard(ctx, state) {
    const cfg = S();
    const G = window.CommonsGrades;
    const rows = gpaRows();
    const r = G.computeGpa(rows, { ...cfg, gpaPrior: {} });
    const goal = gpaGoal();
    const now = r.unweighted;
    const edit = state.goalEdit || !goal;
    const input = h("input", { class: "input", type: "number", min: 0, max: 4, step: 0.01, value: goal || "", placeholder: "3.8", "aria-label": "Unweighted term GPA goal" });
    const form = h("form", { class: "tgoal__form", onsubmit: (e) => { e.preventDefault(); const v = Number(input.value); state.goalEdit = false; Commons.save({ gpaGoal: v > 0 ? Math.min(4, v) : 0 }).then(() => ctx.render()); } },
      input, h("button", { class: "btn small", type: "submit" }, "Save"),
      goal ? h("button", { class: "btn small ghost", type: "button", onclick: () => { state.goalEdit = false; ctx.render(); } }, "Cancel") : null);

    // Fewest, smallest bumps: raise whichever class is closest to its next letter until the GPA reaches the goal.
    let plan = [], reachable = true;
    if (goal && now != null && now < goal) {
      const scale = [...(cfg.gpaScale || [])].sort((a, b) => a.min - b.min);
      const sim = rows.map((x) => ({ ...x }));
      const bumps = new Map();
      for (let n = 0; n < 40; n++) {
        const g = G.computeGpa(sim, { ...cfg, gpaPrior: {} });
        if (g.unweighted >= goal - 1e-9) break;
        let best = null;
        for (const x of sim) {
          if (x.pct == null || x.points == null || x.weight === "none" || !x.credits) continue;
          const next = scale.find((l) => l.min > Commons.roundPct(x.pct) && l.points > x.points);
          if (!next) continue;
          const gap = Commons.reaches(next.min) - x.pct;
          if (!best || gap < best.gap) best = { x, next, gap };
        }
        if (!best) { reachable = false; break; }
        const orig = rows.find((o) => o.id === best.x.id);
        best.x.pct = Commons.reaches(best.next.min); best.x.points = best.next.points;
        bumps.set(best.x.id, { name: orig.name, id: orig.id, letter: best.next.letter, gap: Commons.reaches(best.next.min) - orig.pct });
      }
      plan = [...bumps.values()];
    }
    const frac = goal && now != null ? Math.max(0, Math.min(1, now / goal)) : 0;
    const sub = !goal ? "Set the unweighted GPA you're aiming for, up to 4.0."
      : now == null ? "Your goal fills in once classes have grades."
      : now >= goal ? "You're at your goal. Keep it there."
      : !reachable ? "Out of reach even with every class raised as far as it goes."
      : `Raise ${plan.length} class${plan.length === 1 ? "" : "es"} to get there.`;

    return h("section", { class: "gtile tgoal", "aria-label": "Term goal" },
      h("div", { class: "tgoal__head" },
        h("div", {}, h("h3", {}, "Term goal"), h("p", { class: "gtile__sub" }, sub)),
        goal && !edit ? h("button", { class: "iconbtn", type: "button", "aria-label": "Change term goal", title: "Change goal", onclick: () => { state.goalEdit = true; ctx.render(); } }, K.icon("settings", 16)) : null),
      edit ? form : null,
      h("div", { class: "tgoal__main" },
        h("div", {}, h("strong", { class: "gtile__num" }, now == null ? "—" : now.toFixed(2)), h("span", { class: "gtile__label" }, "Unweighted GPA now")),
        goal ? h("div", { class: "tgoal__progress" },
          h("div", { class: "tgoal__labels" }, h("b", {}, `${Math.round(frac * 100)}%`), h("span", {}, `of your ${goal.toFixed(goal % 1 ? 2 : 1)} goal`)),
          h("div", { class: "gcard__bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(frac * 100)), "aria-label": "Progress to term goal" }, h("i", { style: { width: `${frac * 100}%`, background: "var(--c-accent)" } }))) : null),
      plan.length && reachable ? h("ul", { class: "tgoal__plan" }, ...plan.slice(0, 4).map((p) =>
        h("li", {}, h("button", { type: "button", onclick: () => ctx.go("grades", { course: p.id }) }, dot(p.id), h("span", {}, p.name), h("b", {}, `→ ${p.letter}`), h("em", {}, `${p.gap.toFixed(1)}% away`))))) : null);
  }

  // ---------------- Grades overview: GPA tiles + one card per class ----------------
  const dateOf = (a) => { const sub = a.submission || {}; return Date.parse(sub.graded_at || sub.submitted_at || a.due_at || ""); };
  // Running grade after each graded assignment, oldest first, ending at today's real grade.
  function courseSeries(groups, weighted) {
    const G = window.CommonsGrades;
    const times = new Set();
    for (const g of groups) for (const a of g.assignments || []) {
      if (a.submission?.score == null || a.submission?.excused || a.omit_from_final_grade) continue;
      const t = dateOf(a); if (t < Date.now()) times.add(t); // work graded before its due date is covered by today's point
    }
    const out = [...times].sort((x, y) => x - y).map((t) => ({ t, v: G.totalScore(groups.map((g) => ({ ...g, assignments: (g.assignments || []).filter((a) => dateOf(a) <= t) })), weighted) })).filter((p) => p.v != null);
    const real = G.totalScore(groups, weighted);
    if (real != null) out.push({ t: Date.now(), v: real });
    return out;
  }
  function spark(series, { color, projected, w = 280, hgt = 96 } = {}) {
    if (series.length < 2 && projected == null) return h("div", { class: "spark spark--empty" }, "Not enough graded work for a trend yet");
    const scale = S().gpaScale || [];
    const vals = series.map((p) => p.v).concat(projected != null ? [projected] : []);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi - lo < 10) { const m = (hi + lo) / 2; lo = m - 5; hi = m + 5; }
    lo = Math.max(0, Math.floor(lo - 2)); hi = Math.min(110, Math.ceil(hi + 2));
    const L = 20, R = projected != null ? w - 8 : w - 6, T = 6, B = hgt - 18;
    const xEnd = projected != null ? L + (R - L) * 0.78 : R;
    const t0 = series[0]?.t ?? Date.now(), t1 = Date.now();
    const x = (t) => (t1 === t0 ? xEnd : L + ((t - t0) / (t1 - t0)) * (xEnd - L));
    const y = (v) => B - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (B - T);
    const pts = series.map((p) => [x(p.t), y(p.v)]);
    const d = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const guides = scale.filter((r) => /^[A-D]$/.test(r.letter) && r.min > lo && r.min < hi).map((r) => [
      K.svg("line", { x1: L, x2: w, y1: y(r.min), y2: y(r.min), class: "spark__guide" }),
      K.svg("text", { x: 2, y: y(r.min) + 3, class: "spark__tick" }, r.letter)]);
    const last = pts[pts.length - 1];
    const fmtD = (t) => new Date(t).toLocaleDateString([], { month: "short", day: "numeric" });
    // Hovering snaps to the nearest graded point and shows the grade then.
    const stops = series.map((p, i) => ({ x: pts[i][0], y: pts[i][1], v: p.v, when: i === series.length - 1 ? "Today" : fmtD(p.t) }));
    if (projected != null) stops.push({ x: R, y: y(projected), v: projected, when: "What-if" });
    const hair = K.svg("line", { y1: T, y2: B, class: "spark__hair" });
    const mark = K.svg("circle", { r: 4, class: "spark__mark", style: `fill:${color}` });
    const tip = h("div", { class: "spark__tip", "aria-hidden": "true" });
    const box = h("div", { class: "spark" });
    const show = (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * w;
      const s = stops.reduce((a, b) => (Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a));
      hair.setAttribute("x1", s.x); hair.setAttribute("x2", s.x);
      mark.setAttribute("cx", s.x); mark.setAttribute("cy", s.y);
      tip.replaceChildren(h("b", {}, `${s.v.toFixed(1)}%`), h("span", {}, s.when));
      box.classList.add("on");
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.max(half, Math.min(r.width - half, (s.x / w) * r.width))}px`;
      tip.style.top = `${(s.y / hgt) * r.height}px`;
    };
    const svg = K.svg("svg", { viewBox: `0 0 ${w} ${hgt}`, role: "img", "aria-label": `Grade trend from ${series[0]?.v.toFixed(1)}% to ${last ? series[series.length - 1].v.toFixed(1) : ""}%` },
        guides,
        pts.length > 1 ? K.svg("path", { d: `${d} L${last[0].toFixed(1)} ${B} L${pts[0][0].toFixed(1)} ${B} Z`, class: "spark__area", style: `fill:${color}` }) : null,
        pts.length > 1 ? K.svg("path", { d, class: "spark__line", style: `stroke:${color}` }) : null,
        projected != null && last ? [K.svg("path", { d: `M${last[0]} ${last[1]} L${R} ${y(projected)}`, class: "spark__proj", style: `stroke:${color}` }),
          K.svg("circle", { cx: R, cy: y(projected), r: 3.5, class: "spark__hollow", style: `stroke:${color}` })] : null,
        last ? K.svg("circle", { cx: last[0], cy: last[1], r: 3.5, style: `fill:${color}` }) : null,
        hair, mark);
    if (stops.length) {
      box.addEventListener("pointermove", show);
      box.addEventListener("pointerdown", show);
      box.addEventListener("pointerleave", () => box.classList.remove("on"));
    }
    box.append(svg, tip,
      h("div", { class: "spark__axis" }, h("span", {}, series.length > 1 ? fmtD(series[0].t) : ""), h("span", {}, "Today"), projected != null ? h("span", {}, "What-if") : null));
    return box;
  }

  function gradesOverview(ctx, state) {
    const s = st();
    const cfg = S();
    const G = window.CommonsGrades;
    const courses = visibleCourses();
    const whatIf = state.mode === "whatif";

    const sum = gpaSummary();
    const tiles = h("div", { class: "gtiles" },
      termGoalCard(ctx, state),
      h("section", { class: "gtile gtrend", "aria-label": "GPA trend" },
        h("div", { class: "tgoal__head" },
          h("div", {}, h("h3", {}, "GPA trend"), h("p", { class: "gtile__sub" }, sum.w.cumulative != null ? `Cumulative ${cumulativeText(sum)}, over ${sum.w.credits} credit${sum.w.credits === 1 ? "" : "s"}` : "Builds as you finish each term")),
          h("button", { class: "iconbtn", type: "button", "aria-label": "Edit terms", title: "Edit terms", onclick: () => { state.tab = "gpa"; ctx.render(); } }, K.icon("settings", 16))),
        gpaTrendChart(ctx, sum, 620, 170)));
    const seg = h("div", { class: "seg small", role: "radiogroup", "aria-label": "Show" }, ...[["real", "Real grades"], ["whatif", "What-if"]].map(([k, l]) =>
      h("button", { type: "button", role: "radio", "aria-checked": String((state.mode || "real") === k), onclick: () => { state.mode = k; ctx.render(); } }, l)));

    // Overall what-if: this term's and cumulative GPA with every changed grade counted in.
    const tried = {}; // course id → what-if percent
    const totals = h("section", { class: "card wiall", "aria-label": "What-if GPA", "aria-live": "polite" });
    const paintTotals = () => {
      if (!whatIf) return;
      const rows = gpaRows();
      const calc = (list) => { const r = G.computeGpa(list, { ...cfg, gpaPrior: {} }); return { w: r.gpa, uw: r.unweighted, credits: r.credits }; };
      const was = calc(rows);
      const now = calc(rows.map((r) => (tried[r.id] == null ? r : { ...r, pct: tried[r.id], points: Commons.letterFor(tried[r.id], cfg.gpaScale)?.points })));
      const live = { ...(sum.current || { name: "This term" }), gpa: now.uw, weighted: now.w, credits: now.credits };
      const terms = sum.current ? sum.terms.map((t) => (t === sum.current ? live : t)) : [...sum.terms, live];
      const n = Object.values(tried).filter((v) => v != null).length;
      const stat = (label, val, before) => {
        const diff = val != null && before != null ? Math.round(val * 100) / 100 - Math.round(before * 100) / 100 : 0;
        return h("div", { class: "wiall__stat" }, h("span", {}, label), h("strong", {}, val == null ? "—" : val.toFixed(2)),
          h("em", { class: diff > 0.001 ? "up" : diff < -0.001 ? "down" : "" }, Math.abs(diff) > 0.001 ? `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(2)}` : "No change"));
      };
      const goal = gpaGoal();
      totals.replaceChildren(
        h("div", { class: "wiall__head" },
          h("div", {}, h("h3", {}, "What-if GPA"), h("p", {}, !n ? "Click a class's percent to change it, or open a class to try assignment scores."
            : `${n} class${n === 1 ? "" : "es"} changed.${goal && now.uw != null ? (now.uw >= goal - 1e-9 ? ` Reaches your ${goal} goal.` : ` ${(goal - now.uw).toFixed(2)} short of your ${goal} goal.`) : ""}`)),
          n ? h("button", { class: "btn small ghost", type: "button", onclick: () => { state.pct = {}; for (const k of Object.keys(state.overrides)) delete state.overrides[k]; ctx.render(); } }, "Reset all") : null),
        h("div", { class: "wiall__stats" },
          stat("Unweighted, this term", now.uw, was.uw), stat("Weighted, this term", now.w, was.w),
          stat("Cumulative weighted", totalTerms(terms, "w").cumulative, sum.w.cumulative), stat("Cumulative unweighted", totalTerms(terms, "uw").cumulative, sum.uw.cumulative)));
    };

    const painters = [];
    const cards = courses.map((c) => {
      const id = String(c.id), color = s.color(id), g = s.grade(id);
      const ov = state.overrides[id] || {};
      const edited = () => Object.keys(ov).length > 0;
      let data = null; // assignments, once loaded
      const letterEl = h("span", { class: "gcard__letter" });
      const pctEl = whatIf
        ? h("button", { class: "gcard__pct edit", type: "button", title: "Change this grade", onclick: () => edit() })
        : h("span", { class: "gcard__pct" });
      const pctIn = h("input", { class: "input gcard__pctin", type: "number", min: 0, max: 150, step: "any", inputmode: "decimal", hidden: true, "aria-label": `What-if percent for ${s.short(id)}` });
      const undo = h("button", { class: "linkbtn", type: "button", hidden: true, onclick: () => { delete state.pct[id]; for (const k of Object.keys(ov)) delete ov[k]; paintCard(); } }, "Undo");
      const close = () => { pctIn.onblur = null; pctIn.hidden = true; pctEl.hidden = false; paintCard(); };
      const edit = () => {
        const before = state.pct[id];
        pctIn.value = shown() == null ? "" : String(+shown().toFixed(1));
        pctEl.hidden = true; pctIn.hidden = false; pctIn.focus(); pctIn.select();
        pctIn.oninput = () => {
          if (pctIn.value === "") delete state.pct[id]; else state.pct[id] = Math.max(0, Math.min(150, Number(pctIn.value) || 0));
          paintCard();
        };
        pctIn.onkeydown = (e) => {
          if (e.key === "Escape") { e.stopPropagation(); if (before == null) delete state.pct[id]; else state.pct[id] = before; }
          if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); close(); pctEl.focus(); }
        };
        pctIn.onblur = close;
      };
      const lbl = h("span", { class: "gcard__lbl" }, "Current grade");
      const chart = h("div", { class: "gcard__chart" }, h("div", { class: "skeleton", style: { height: "96px" } }));
      const goalBox = h("div", { class: "gcard__goal" });
      const open = () => ctx.go("grades", { course: id });
      const card = h("article", { class: "gcard", style: { "--cc": color }, tabindex: "0", "aria-label": `${s.short(id)} grade`,
        onclick: (e) => { if (!e.target.closest("button,input,a,form")) open(); },
        onkeydown: (e) => { if (e.key === "Enter" && e.target === card) open(); } },
        h("div", { class: "gcard__top" }, dot(id), h("strong", { class: "gcard__name" }, s.short(id)),
          h("button", { class: "iconbtn", type: "button", "aria-label": `What-if for ${s.short(id)}`, title: "Try scores", onclick: open }, K.icon("arrowRight", 15))),
        h("div", { class: "gcard__score" }, h("div", {}, pctEl, pctIn, h("div", { class: "gcard__sub" }, lbl, undo)), letterEl),
        chart, goalBox);

      const paintGoal = (cur) => {
        const goal = cfg.gradeGoals?.[id];
        if (goal == null || goal === "") {
          const input = h("input", { class: "input", type: "number", min: 0, max: 150, step: 0.5, placeholder: "90", "aria-label": `Goal for ${s.short(id)}, percent` });
          const form = h("form", { class: "gcard__goalform", hidden: true, onsubmit: (e) => { e.preventDefault(); if (input.value === "") return; Commons.save({ gradeGoals: { ...S().gradeGoals, [id]: Number(input.value) } }).then(() => ctx.render()); } },
            input, h("span", { class: "muted" }, "%"), h("button", { class: "btn small", type: "submit" }, "Set"));
          const btn = h("button", { class: "gcard__setgoal", type: "button", onclick: () => { btn.hidden = true; form.hidden = false; input.focus(); } }, K.icon("target", 15), "Set a goal");
          goalBox.replaceChildren(btn, form);
          return;
        }
        const reached = cur != null && Commons.roundPct(cur) >= goal;
        const frac = cur == null ? 0 : Math.max(0, Math.min(1, cur / goal));
        let need = "";
        if (!reached && data && !(whatIf && state.pct[id] != null)) {
          const n = G.neededFor(Commons.reaches(goal), data.groups, data.weighted, whatIf ? ov : {});
          need = n.impossible ? "Out of reach with what's left" : n.none ? "Everything's graded" : n.pct > 100 ? `Needs extra credit on the ${n.count} left` : `Average ${n.pct.toFixed(0)}% on the ${n.count} left`;
        }
        goalBox.replaceChildren(
          h("div", { class: "gcard__bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(frac * 100)), "aria-label": `Progress to ${goal}% goal` },
            h("i", { style: { width: `${(frac * 100).toFixed(1)}%` } })),
          h("div", { class: "gcard__goaltext" },
            h("span", {}, reached ? h("b", {}, `Goal reached: ${goal}%${letterOf(goal) ? ` (${letterOf(goal)})` : ""}`) : [`${Math.round(frac * 100)}% of the way to `, h("b", {}, `${goal}%${letterOf(goal) ? ` (${letterOf(goal)})` : ""}`)]),
            need ? h("span", { class: "muted" }, need) : null),
          h("button", { class: "linkbtn gcard__editgoal", type: "button", onclick: () => { const g2 = { ...S().gradeGoals }; delete g2[id]; Commons.save({ gradeGoals: g2 }).then(() => ctx.render()); } }, "Change goal"));
      };
      const real = () => g?.pct ?? (data && G.totalScore(data.groups, data.weighted)) ?? null; // Canvas's own total first, the one GPA uses
      const trial = () => (!whatIf ? null : state.pct[id] ?? (data && edited() ? G.totalScore(data.groups, data.weighted, ov) : null));
      const shown = () => trial() ?? real();
      const paintCard = () => {
        const was = real(), proj = trial(), cur = proj ?? was;
        tried[id] = proj;
        pctEl.textContent = cur == null ? (whatIf ? "Add" : "—") : fmtPct(cur);
        letterEl.textContent = letterOf(cur);
        letterEl.hidden = cur == null;
        undo.hidden = proj == null;
        card.classList.toggle("wi-on", proj != null);
        lbl.textContent = proj == null ? "Current grade" : was == null ? "What-if grade" : `What-if, ${proj - was >= 0 ? "+" : ""}${(proj - was).toFixed(1)} from real`;
        if (data) chart.replaceChildren(spark(data.series, { color, projected: proj }));
        paintGoal(cur);
        paintTotals();
      };
      painters.push(paintCard);
      loadCourseGrades(id).then(({ groups, weighted }) => {
        data = { groups, weighted, series: courseSeries(groups, weighted) };
        if (g && data.series.length) data.series.at(-1).v = g.pct;
        paintCard();
      }).catch(() => chart.replaceChildren(h("div", { class: "spark spark--empty" }, "Couldn't load assignments")));
      return card;
    });
    painters.forEach((f) => f());

    return h("div", { class: "gov" }, tiles,
      h("div", { class: "gov__head" }, h("h2", {}, "Your classes"), seg),
      whatIf && courses.length ? totals : null,
      courses.length ? h("div", { class: "gcards" }, ...cards) : h("p", { class: "empty" }, s.status === "loading" ? "Loading…" : "No courses yet."));
  }

  views.grades = function (ctx) {
    const s = st();
    const courses = visibleCourses();
    const state = ctx.state.grades ||= { tab: "overview", mode: "real", course: null, overrides: {}, pct: {}, goal: {} };
    if (ctx.params.course) { state.course = String(ctx.params.course); state.tab = "whatif"; ctx.params.course = null; }
    if (ctx.params.tab) { state.tab = ctx.params.tab; ctx.params.tab = null; }
    if (!state.course || !courses.some((c) => String(c.id) === state.course)) state.course = courses[0] ? String(courses[0].id) : null;
    const ink = h("span", { class: "tabs__ink", "aria-hidden": "true" });
    const tabs = h("div", { class: "tabs ink", role: "tablist", "aria-label": "Grades" });
    const body = h("div");
    const paint = () => {
      tabs.replaceChildren(...[["overview", "Overview"], ["whatif", "What-if"], ["gpa", "GPA"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(state.tab === k), onclick: () => { if (state.tab !== k) { state.tab = k; paint(); } } }, l)), ink);
      ctx.slideInk(tabs, ink);
      if (state.tab === "gpa") { body.replaceChildren(gpaPanel()); return; }
      if (state.tab === "overview") { body.replaceChildren(gradesOverview({ ...ctx, render: paint }, state)); return; }
      if (!courses.length) { body.replaceChildren(s.status === "loading" ? skeletonRows() : h("p", { class: "empty" }, "No courses yet.")); return; }
      const list = h("nav", { class: "wi__courses", "aria-label": "Courses" }, ...courses.map((c) => {
        const id = String(c.id), g = s.grade(id), edited = state.pct[id] != null || Object.keys(state.overrides[id] || {}).length;
        return h("button", { type: "button", class: "wi__course", "aria-current": id === state.course ? "true" : null, onclick: () => { state.course = id; paint(); } },
          dot(id), h("span", { class: "wi__cname" }, s.short(id)), edited ? h("span", { class: "wi__dotedit", title: "Has what-if changes" }) : null,
          h("span", { class: "wi__cgrade" }, g ? letterOf(g.pct) || fmtPct(g.pct) : "–"));
      }));
      body.replaceChildren(h("div", { class: "wi" }, list, whatIfPanel(state.course, state)));
    };
    paint();
    return h("div", { class: "page" }, statusBanner(),
      h("div", { class: "hero" }, h("div", {}, h("h1", {}, "Grades"), h("p", { class: "sub" }, "See where every class stands, try scores, and track your goals."))),
      tabs, body);
  };

  // ---------------- focus timer ----------------
  // What the timer is for: a to-do item, or a whole course (stored as "course:<id>").
  function focusTarget(key) {
    const s = st();
    if (!key) return null;
    if (String(key).startsWith("course:")) {
      const id = String(key).slice(7);
      return s.data.courses.some((c) => String(c.id) === id) ? { title: s.short(id), url: `/courses/${id}`, open: "Open course" } : null;
    }
    const t = s.tasks().find((x) => x.key === key && !x.done);
    return t ? { title: t.title, url: t.url, open: "Open assignment" } : null;
  }

  views.focus = function (ctx) {
    const F = ctx.focus;
    const f = F.get();
    if (ctx.params.task) { F.task(ctx.params.task); ctx.params.task = null; }
    const open = st().tasks().filter((t) => !t.done);
    const current = focusTarget(f.task);
    const R = 108, C = 2 * Math.PI * R;
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 240 240"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "ring");
    const mk = (cls) => { const c = document.createElementNS(SVG, "circle"); c.setAttribute("class", cls); c.setAttribute("cx", "120"); c.setAttribute("cy", "120"); c.setAttribute("r", String(R)); svg.append(c); return c; };
    mk("ring__track"); const prog = mk("ring__prog");
    prog.style.strokeDasharray = String(C);
    const time = h("strong", { class: "focus__time", role: "timer", "aria-live": "off" });
    const paintRing = () => {
      const left = F.remaining(), total = F.total();
      time.textContent = F.clock(left);
      prog.style.strokeDashoffset = String(C * (1 - (total ? (total - left) / total : 0)));
    };
    paintRing();
    if (F.running()) { const iv = setInterval(() => { if (!time.isConnected) return clearInterval(iv); paintRing(); }, 1000); }
    const opt = (value, label) => h("option", { value, ...(value === f.task ? { selected: true } : {}) }, label);
    const group = (label, opts) => (opts.length ? h("optgroup", { label }, ...opts) : null);
    const pick = h("select", { class: "select", "aria-label": "What are you working on?" },
      h("option", { value: "" }, "Nothing picked"),
      group("Courses", visibleCourses().map((c) => opt(`course:${c.id}`, st().short(c.id)))),
      group("To-do", open.slice(0, 40).map((t) => opt(t.key, `${t.title}${t.courseId ? " · " + st().short(t.courseId) : ""}`))));
    pick.addEventListener("change", () => { F.task(pick.value); ctx.go("focus"); });
    const mins = h("input", { class: "input", type: "number", min: 5, max: 120, step: 5, value: S().focusMinutes || 25, style: { width: "72px" }, "aria-label": "Focus length in minutes" });
    mins.addEventListener("change", () => { const m = Math.min(120, Math.max(5, Number(mins.value) || 25)); Commons.save({ focusMinutes: m }).then(() => { if (f.mode === "focus" && !F.running()) F.reset(); }); });
    const sound = h("input", { type: "checkbox", class: "switch", "aria-label": "Timer sound", ...(S().focusSound ? { checked: true } : {}) });
    sound.addEventListener("change", () => Commons.save({ focusSound: sound.checked }));
    const test = h("button", { class: "btn small ghost", type: "button", onclick: () => F.testSound().then((r) => { if (r?.ok === false) ctx.toast("Couldn't play the sound. Reload this page and try again."); }) }, K.icon("play", 13), "Play it");
    const running = F.running();
    return h("div", { class: "page" },
      h("div", { class: "hero" }, h("div", {}, h("h1", {}, "Focus"), h("p", { class: "sub" }, f.done ? `${f.done} session${f.done === 1 ? "" : "s"} done today` : "Work in short rounds with breaks between."))),
      h("div", { class: "focus" },
        h("div", { class: "seg", role: "radiogroup", "aria-label": "Timer mode" }, ...Object.entries(F.MODES).map(([k, m]) =>
          h("button", { type: "button", role: "radio", "aria-checked": String(f.mode === k), onclick: () => F.mode(k) }, m.label))),
        h("div", { class: "focus__dial" }, svg, h("div", { class: "focus__center" }, time, h("span", {}, current ? current.title : F.MODES[f.mode].label))),
        h("div", { class: "focus__controls" },
          h("button", { class: "btn big", type: "button", onclick: () => (running ? F.pause() : F.start()) }, K.icon(running ? "pause" : "play", 16), running ? "Pause" : F.remaining() < F.total() ? "Resume" : "Start"),
          h("button", { class: "btn ghost big", type: "button", onclick: () => F.reset(), disabled: !running && F.remaining() === F.total() }, "Reset")),
        h("section", { class: "card focus__opts" },
          h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Working on"), h("span", {}, "A course or an assignment")), pick),
          h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Focus length")), h("span", { class: "inline" }, mins, h("span", { class: "muted small" }, "min"))),
          h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Sound"), h("span", {}, "Rings when a focus round or break ends")), h("span", { class: "inline" }, test, sound)),
          current?.url ? h("div", { class: "field" }, h("span", { class: "field__text" }, h("span", {}, "The timer keeps going while you work in Canvas.")), h("a", { class: "btn small ghost", href: current.url }, current.open)) : null)));
  };

  // ---------------- notes ----------------
  views.notes = function (ctx) {
    const s = st();
    let notes = [...(S().notesList || [])].sort((a, b) => b.updated - a.updated);
    const blank = () => ({ id: "n" + Date.now(), title: "", body: "", courseId: "", updated: Date.now() });
    if (!notes.length) { notes = [blank()]; Commons.save({ notesList: notes }); }
    let current = notes.find((n) => n.id === ctx.params.id) || notes[0];
    const listBox = h("div", { class: "notes__items" });
    const search = h("input", { class: "input", type: "search", placeholder: "Search notes", "aria-label": "Search notes" });
    const editor = h("div", { class: "notes__editor" });
    const saved = h("span", { class: "small muted", "aria-live": "polite" });
    let t;
    const persist = () => { clearTimeout(t); t = setTimeout(() => { Commons.save({ notesList: notes }); saved.textContent = "Saved"; }, 400); };
    const paintList = () => {
      const q = search.value.toLowerCase();
      listBox.replaceChildren(...notes.filter((n) => !q || (n.title + n.body).toLowerCase().includes(q)).map((n) =>
        h("button", { class: "note-item", type: "button", "aria-current": String(n === current), onclick: () => { current = n; paintList(); paintEditor(); } },
          h("strong", {}, n.title || "Untitled"), h("span", { class: "small muted" }, `${n.courseId ? s.short(n.courseId) + " · " : ""}${new Date(n.updated).toLocaleDateString([], { month: "short", day: "numeric" })}`))));
    };
    const paintEditor = () => {
      if (!current) { editor.replaceChildren(h("div", { class: "empty" }, h("strong", {}, "No note selected"))); return; }
      const title = h("input", { class: "notes__title", value: current.title, placeholder: "Untitled", "aria-label": "Note title" });
      const body = h("textarea", { class: "notes__body", placeholder: "Start writing", "aria-label": "Note" });
      body.value = current.body;
      const course = h("select", { class: "select", "aria-label": "Course" }, h("option", { value: "" }, "No course"),
        ...visibleCourses().map((c) => h("option", { value: c.id, ...(String(c.id) === current.courseId ? { selected: true } : {}) }, s.short(c.id))));
      const upd = () => { Object.assign(current, { title: title.value, body: body.value, courseId: course.value, updated: Date.now() }); saved.textContent = ""; persist(); paintList(); };
      title.addEventListener("input", upd); body.addEventListener("input", upd); course.addEventListener("change", upd);
      editor.replaceChildren(h("div", { style: { display: "flex", gap: "8px", alignItems: "center" } }, course, h("span", { style: { flex: 1 } }), saved,
        h("button", { class: "iconbtn", type: "button", "aria-label": "Delete note", onclick: () => { notes = notes.filter((n) => n !== current); current = notes[0]; Commons.save({ notesList: notes }); paintList(); paintEditor(); } }, K.icon("trash", 16))),
        title, body);
    };
    search.addEventListener("input", paintList);
    paintList(); paintEditor();
    return h("div", { class: "page" },
      h("div", { class: "hero" }, h("h1", {}, "Notes"),
        h("button", { class: "btn", type: "button", onclick: () => { const n = blank(); notes.unshift(n); current = n; Commons.save({ notesList: notes }); paintList(); paintEditor(); editor.querySelector(".notes__title")?.focus(); } }, K.icon("plus", 15), "New note")),
      h("section", { class: "card notes" }, h("div", { class: "notes__list" }, search, listBox), editor));
  };


  // A reorderable list: drag the handle (or use the arrows), and an eye to show or hide.
  function sortList(items, { onOrder, onToggle, label }) {
    const ul = h("ul", { class: "sortlist", "aria-label": label });
    let drag = null;
    const ids = () => [...ul.children].map((li) => li.dataset.id);
    items.forEach((it, i) => {
      const li = h("li", { class: `sortlist__item${it.hidden ? " off" : ""}`, draggable: "true", "data-id": it.id },
        h("span", { class: "hs__grip", "aria-hidden": "true" }, K.icon("grip", 14)),
        it.dot ? h("span", { class: "cdot", style: { "--dot": it.dot } }) : null,
        h("span", { class: "sortlist__label" }, it.label),
        it.extra || null,
        h("span", { class: "hs__acts" },
          h("button", { class: "iconbtn", type: "button", "aria-label": `Move ${it.name || it.label} up`, disabled: i === 0 || null, onclick: () => { const o = ids(); o.splice(i, 1); o.splice(i - 1, 0, it.id); onOrder(o); } }, K.icon("up", 14)),
          h("button", { class: "iconbtn", type: "button", "aria-label": `Move ${it.name || it.label} down`, disabled: i === items.length - 1 || null, onclick: () => { const o = ids(); o.splice(i, 1); o.splice(i + 1, 0, it.id); onOrder(o); } }, K.icon("down", 14)),
          h("button", { class: "iconbtn", type: "button", "aria-pressed": String(!it.hidden), "aria-label": `${it.hidden ? "Show" : "Hide"} ${it.name || it.label}`, title: it.hidden ? "Hidden" : "Shown", onclick: () => onToggle(it.id, !!it.hidden) }, K.icon(it.hidden ? "eyeOff" : "eye", 15))));
      li.addEventListener("dragstart", (e) => { if (e.target.closest("input")) return e.preventDefault(); drag = li; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", it.id); requestAnimationFrame(() => li.classList.add("dragging")); });
      li.addEventListener("dragend", () => { li.classList.remove("dragging"); if (drag) { drag = null; onOrder(ids()); } });
      ul.append(li);
    });
    ul.addEventListener("dragover", (e) => {
      if (!drag) return;
      e.preventDefault();
      const after = [...ul.children].find((c) => c !== drag && e.clientY < c.getBoundingClientRect().top + c.offsetHeight / 2);
      if (after) { if (drag.nextSibling !== after) ul.insertBefore(drag, after); } else if (ul.lastElementChild !== drag) ul.append(drag);
    });
    ul.addEventListener("drop", (e) => e.preventDefault());
    return ul;
  }

  const RAIL_NAMES = { overview: "Home", courses: "Courses", calendar: "Calendar", inbox: "Inbox", grades: "Grades", focus: "Focus", notes: "Notes" };
  function layoutTab(ctx, cfg, sw) {
    const s = st();
    const title = h("input", { class: "input", type: "text", maxLength: 24, value: cfg.brandName ?? "Commons", placeholder: "Commons", "aria-label": "Sidebar title", style: { width: "160px" } });
    title.addEventListener("change", () => Commons.save({ brandName: title.value.trim() || "Commons" }));
    const seg = (key, opts, labelText) => h("div", { class: "seg small", role: "radiogroup", "aria-label": labelText }, ...opts.map(([k, l]) =>
      h("button", { type: "button", role: "radio", "aria-checked": String((cfg[key] || opts[0][0]) === k), onclick: () => Commons.save({ [key]: k }) }, l)));
    const round = h("input", { type: "range", min: 0, max: 20, step: 1, value: cfg.roundness ?? 8, "aria-label": "Corner roundness" });
    round.addEventListener("change", () => Commons.save({ roundness: Number(round.value) }));
    const field = (label, hint, control) => h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, label), hint ? h("span", {}, hint) : null), control);

    const railOrder = window.CommonsRailOrder(cfg.railOrder).filter((k) => RAIL_NAMES[k]);
    const railHidden = new Set(cfg.railHidden || []);
    const links = sortList(railOrder.map((k) => ({ id: k, label: RAIL_NAMES[k], hidden: railHidden.has(k) })), {
      label: "Sidebar links",
      onOrder: (o) => Commons.save({ railOrder: o }),
      onToggle: (id, show) => Commons.save({ railHidden: show ? [...railHidden].filter((x) => x !== id) : [...railHidden, id] }),
    });

    const hidC = new Set((cfg.hiddenCourses || []).map(String));
    const courses = sortList(s.orderedCourses().map((c) => {
      const id = String(c.id);
      const nick = h("input", { class: "input sortlist__nick", type: "text", value: cfg.cardNicknames?.[id] || "", placeholder: s.short(id), "aria-label": `Name for ${s.short(id)}`, title: c.name });
      nick.addEventListener("change", () => { const n = { ...S().cardNicknames }; if (nick.value.trim()) n[id] = nick.value.trim(); else delete n[id]; Commons.save({ cardNicknames: n }); });
      return { id, label: nick, name: s.short(id), dot: s.color(id), hidden: hidC.has(id) };
    }), {
      label: "Courses",
      onOrder: (o) => Commons.save({ courseOrder: o }),
      onToggle: (id, show) => Commons.save({ hiddenCourses: show ? [...hidC].filter((x) => x !== id) : [...hidC, id] }),
    });

    return [
      h("div", { class: "card" },
        sw("showBrand", "Show the Commons logo", "The mark and title at the top of the sidebar."),
        field("Sidebar title", null, title),
        sw("railCounts", "Number badges", "Due-today and unread counts in the sidebar."),
        sw("showCourses", "Courses in the sidebar")),
      h("div", { class: "card" }, h("div", { class: "card__head" }, h("h3", {}, "Sidebar links"), h("span", { class: "muted small" }, "Drag to reorder")), links),
      s.data.courses.length ? h("div", { class: "card" }, h("div", { class: "card__head" }, h("h3", {}, "Courses"), h("span", { class: "muted small" }, "Drag, rename or hide")), courses) : null,
      h("div", { class: "card" },
        sw("showGreeting", "Greeting on Home"),
        field("To-do style", null, seg("todoStyle", [["list", "List"], ["cards", "Cards"]], "To-do style")),
        field("Spacing", null, seg("density", [["comfortable", "Comfortable"], ["compact", "Compact"]], "Spacing")),
        field("Corner roundness", null, round),
        field("Home sections", "Move, hide or add sections like Quick note and GPA trend, in the main area or the side.",
          h("button", { class: "btn small ghost", type: "button", onclick: () => { ctx.closeSettings(); ctx.go("overview", { customize: true }); } }, K.icon("layout", 14), "Arrange Home"))),
    ];
  }

  // ---------------- settings popup ----------------
  function settingsDialog(ctx, startTab = "look") {
    const T = CommonsThemes.THEMES;
    let tab = startTab;
    const body = h("div", { class: "modal__body" });
    const tabsEl = h("div", { class: "tabs", role: "tablist" });
    const sw = (key, label, hint) => {
      const el = h("input", { type: "checkbox", class: "switch", ...(S()[key] ? { checked: true } : {}) });
      el.addEventListener("change", () => Commons.save({ [key]: el.checked }));
      return h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, label), hint ? h("span", {}, hint) : null), el);
    };
    const paint = () => {
      const cfg = S();
      const active = CommonsThemes.resolve(cfg);
      tabsEl.replaceChildren(...[["look", "Appearance"], ["layout", "Layout"], ["general", "General"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(tab === k), onclick: () => { tab = k; paint(); } }, l)));
      if (tab === "look") {
        const auto = cfg.themeSchedule === "system";
        const gallery = h("div", { class: "themes", role: "radiogroup", "aria-label": "Theme" }, ...Object.entries(T).map(([id, t]) =>
          h("button", { type: "button", role: "radio", class: "theme", "aria-checked": String(!auto && cfg.theme === id), "aria-label": t.name,
            onclick: () => Commons.save({ theme: id, themeSchedule: "fixed" }),
            style: { "--pv-bg": t.bg, "--pv-rail": t.rail, "--pv-surface": t.surface, "--pv-accent": t.accent, "--pv-line": t.line } },
            h("span", { class: "theme__pv" }, h("i"), h("div", {}, h("b"), h("b"), h("b"))), h("span", { class: "theme__name" }, t.name))));
        const autoEl = h("input", { type: "checkbox", class: "switch", ...(auto ? { checked: true } : {}) });
        autoEl.addEventListener("change", () => Commons.save({ themeSchedule: autoEl.checked ? "system" : "fixed" }));
        const accent = h("input", { type: "color", value: cfg.accentColor || active.accent, "aria-label": "Accent colour" });
        accent.addEventListener("change", () => Commons.save({ accentColor: accent.value }));
        // Fonts grouped by feel. Anything typed on the full settings page (any Google Font) shows as "Other".
        const TF = CommonsThemes;
        const cur = TF.fontInfo(cfg.customFont).name;
        const groups = [...new Set(TF.FONTS.map((f) => f.group))];
        const font = h("select", { class: "select", "aria-label": "Font" },
          ...groups.map((g) => h("optgroup", { label: g }, ...TF.FONTS.filter((f) => f.group === g).map((f) =>
            h("option", { value: f.name === "Inter" ? "" : f.name, ...(cur === f.name ? { selected: true } : {}) }, f.name)))),
          TF.FONTS.some((f) => f.name === cur) ? null : h("optgroup", { label: "Other" }, h("option", { value: cfg.customFont, selected: true }, cur)));
        const info = TF.fontInfo(cfg.customFont);
        const sample = h("span", { class: "font-sample", style: { fontFamily: TF.fontFamily(cfg.customFont) } }, "Homework 12 is due tomorrow at 11:59 PM");
        font.addEventListener("change", () => { TF.loadFont(font.value, document); sample.style.fontFamily = TF.fontFamily(font.value); Commons.save({ customFont: font.value }); });
        body.replaceChildren(gallery,
          h("div", { class: "card" },
            h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Match my device"), h("span", {}, "Light by day, dark when your device is dark.")), autoEl),
            h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Accent colour")),
              h("span", { style: { display: "flex", gap: "8px", alignItems: "center" } }, cfg.accentColor ? h("button", { class: "linkbtn", type: "button", onclick: () => Commons.save({ accentColor: "" }) }, "Reset") : null, accent)),
            h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Font"), sample, info.note ? h("span", { class: "font-note" }, info.note) : null), font)));
      } else if (tab === "layout") {
        body.replaceChildren(...layoutTab(ctx, cfg, sw));
      } else {
        body.replaceChildren(
          h("div", { class: "card" },
            sw("takeover", "Commons sidebar on every Canvas page"),
            sw("openOnHome", "Open Commons on the Canvas home page"),
            sw("reminders", "Due-soon reminders", "A small note on Canvas pages when work is due within a day."),
            sw("reminderNotifications", "Desktop notifications")),
          h("div", { class: "card" },
            sw("cardGrades", "Grades on Canvas course cards"),
            sw("whatIfGrades", "What-if scores on Canvas grade pages"),
            sw("autoExpandModules", "Expand all modules"),
            sw("linkNewTab", "Open outside links in a new tab")));
      }
    };
    paint();
    const el = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": "Settings", onclick: (e) => { if (e.target === el) ctx.closeSettings(); } },
      h("div", { class: "modal__box" },
        h("div", { class: "modal__head" }, h("h2", {}, "Settings"), h("button", { class: "iconbtn", type: "button", "aria-label": "Close settings", onclick: () => ctx.closeSettings() }, K.icon("close", 18))),
        tabsEl, body,
        h("div", { class: "modal__foot" },
          h("button", { class: "linkbtn", type: "button", onclick: () => chrome.runtime.sendMessage({ type: "open-options" }) }, "More settings", K.icon("external", 14)),
          h("button", { class: "btn", type: "button", onclick: () => ctx.closeSettings() }, "Done"))));
    el.repaint = paint;
    return el;
  }

  window.CommonsViews = { views, settingsDialog, dueText };
})();
