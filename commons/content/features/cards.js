/* Dashboard course cards: grades, upcoming work, styles, palettes, images, editor. */
(function () {
  const { feature, h, waitFor, styleTag, relativeDue, letterFor } = Commons;
  const KEYS = ["cardGrades", "cardGradeFormat", "cardAssignments", "cardAssignmentCount", "cardAssignmentHideDone",
    "cardStyle", "cardColumns", "cardHideImages", "cardGradient", "cardColorPalette", "cardImages", "cardLinks",
    "hiddenCourses", "gpaScale", "todoDone", "relativeDates"];

  let observer;
  let data = null;
  let reapply = null;

  const courseIdOf = (card) => (card.querySelector("a.ic-DashboardCard__link, a[href^='/courses/']")?.getAttribute("href") || "").match(/\/courses\/(\d+)/)?.[1];

  async function loadData() {
    if (data) return data;
    const [courses, planner] = await Promise.all([
      CanvasAPI.courses().catch(() => []),
      CanvasAPI.planner(-1, 21).catch(() => []),
    ]);
    const byCourse = {};
    for (const c of courses) byCourse[c.id] = c;
    data = { byCourse, planner };
    return data;
  }

  function gradeOf(course) {
    const e = (course?.enrollments || []).find((x) => x.type === "student" || x.type === "StudentEnrollment") || course?.enrollments?.[0];
    if (!e) return null;
    const pct = e.computed_current_score ?? e.current_period_computed_current_score;
    const letter = e.computed_current_grade ?? e.current_period_computed_current_grade;
    return { pct, letter };
  }

  function formatGrade(g, s) {
    if (!g || g.pct == null) return null;
    const letter = letterFor(g.pct, s.gpaScale)?.letter;
    const pct = `${Number(g.pct).toFixed(1)}%`;
    if (s.cardGradeFormat === "letter") return letter || pct;
    if (s.cardGradeFormat === "both") return letter ? `${letter} · ${pct}` : pct;
    return pct;
  }

  function plannerKey(item) { return `${item.plannable_type}_${item.plannable_id}`; }
  function isDone(item, s) {
    return !!(item.planner_override?.marked_complete || item.submissions?.submitted || item.submissions?.graded || s.todoDone?.[plannerKey(item)]);
  }

  function decorate(card, s) {
    const id = courseIdOf(card);
    if (!id) return;
    card.dataset.commonsCourse = id;
    const course = data.byCourse[id];
    const header = card.querySelector(".ic-DashboardCard__header") || card;
    const hero = card.querySelector(".ic-DashboardCard__header_hero");

    // Hide
    card.closest(".ic-DashboardCard__box > div, .ic-DashboardCard")?.classList.toggle("commons-hidden", s.hiddenCourses.includes(id));
    card.classList.toggle("commons-hidden", s.hiddenCourses.includes(id));

    // Colour palette / gradient
    const cards = [...document.querySelectorAll(".ic-DashboardCard")];
    const idx = cards.indexOf(card);
    const palette = CommonsSettings.CARD_PALETTES[s.cardColorPalette];
    if (hero) {
      if (!hero.dataset.commonsOrig) hero.dataset.commonsOrig = hero.style.backgroundColor || "";
      const base = palette ? palette[idx % palette.length] : hero.dataset.commonsOrig;
      hero.style.backgroundColor = base;
      hero.style.backgroundImage = s.cardGradient ? `linear-gradient(135deg, ${base} 0%, color-mix(in oklab, ${base} 72%, #000) 100%)` : "";
      if (s.cardImages[id]) {
        hero.style.backgroundImage = `linear-gradient(rgba(0,0,0,.15), rgba(0,0,0,.15)), url("${encodeURI(s.cardImages[id])}")`;
        hero.style.backgroundSize = "cover";
        hero.style.backgroundPosition = "center";
        hero.style.opacity = "1";
      }
    }

    // Grade badge
    header.querySelector(".commons-grade")?.remove();
    if (s.cardGrades) {
      const label = formatGrade(gradeOf(course), s);
      if (label) header.append(h("div", { class: "commons-grade", title: "Current grade" }, label));
    }

    // Upcoming assignments
    card.querySelector(".commons-card-todo")?.remove();
    if (s.cardAssignments) {
      const items = data.planner
        .filter((it) => String(it.course_id) === String(id) && it.plannable_type !== "announcement" && it.plannable_date)
        .filter((it) => !s.cardAssignmentHideDone || !isDone(it, s))
        .filter((it) => new Date(it.plannable_date) > Date.now() - 864e5 * 1)
        .slice(0, s.cardAssignmentCount);
      const list = h("ul", { class: "commons-card-todo" });
      if (!items.length) list.append(h("li", { class: "commons-card-todo__empty" }, "Nothing due soon"));
      for (const it of items) {
        const due = relativeDue(it.plannable_date);
        list.append(h("li", { class: `commons-card-todo__item tone-${due.tone}` },
          h("a", { href: it.html_url, title: it.plannable?.title }, it.plannable?.title || "Untitled"),
          h("span", { class: "commons-card-todo__due" }, s.relativeDates ? due.label : new Date(it.plannable_date).toLocaleDateString())));
      }
      const anchor = card.querySelector(".ic-DashboardCard__action-container");
      anchor ? anchor.before(list) : card.append(list);
    }

    // Customize button
    if (!header.querySelector(".commons-card-edit")) {
      header.append(h("button", {
        class: "commons-card-edit", type: "button", title: "Customize this card", "aria-label": "Customize this card",
        onclick: (e) => { e.preventDefault(); e.stopPropagation(); openEditor(card, id); },
        html: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14.7 2.3a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4L7.4 15.6 3 17l1.4-4.4z"/></svg>',
      }));
    }
  }

  function openEditor(card, id) {
    document.querySelector(".commons-editor")?.remove();
    const s = Commons.settings;
    const course = data?.byCourse?.[id];
    const hero = card.querySelector(".ic-DashboardCard__header_hero");
    const current = s.cardNicknames[id] || course?.name || card.getAttribute("aria-label") || "";
    const colorHex = (() => {
      const m = (hero?.style.backgroundColor || "").match(/\d+/g);
      return m ? "#" + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("") : "#285843";
    })();
    const nick = h("input", { type: "text", value: current, maxlength: 60 });
    const color = h("input", { type: "color", value: colorHex });
    const img = h("input", { type: "url", placeholder: "https://…/image.jpg", value: s.cardImages[id] || "" });
    const hide = h("input", { type: "checkbox", ...(s.hiddenCourses.includes(id) ? { checked: true } : {}) });
    const status = h("p", { class: "commons-editor__status", role: "status" });
    const close = () => panel.remove();
    const panel = h("div", { class: "commons-editor", role: "dialog", "aria-label": "Customize course card" },
      h("div", { class: "commons-editor__head" }, h("strong", {}, "Customize card"), h("button", { type: "button", class: "commons-x", onclick: close, "aria-label": "Close" }, "×")),
      h("label", {}, "Nickname", nick),
      h("label", { class: "commons-row" }, "Card colour", color),
      h("label", {}, "Background image URL", img),
      h("label", { class: "commons-row" }, hide, "Hide from dashboard"),
      status,
      h("div", { class: "commons-editor__actions" },
        h("button", { type: "button", class: "commons-btn ghost", onclick: close }, "Cancel"),
        h("button", {
          type: "button", class: "commons-btn", onclick: async () => {
            status.textContent = "Saving…";
            try {
              const jobs = [];
              const nn = nick.value.trim();
              if (nn !== current) jobs.push(CanvasAPI.setNickname(id, nn === course?.original_name || nn === course?.name ? "" : nn));
              if (color.value.toLowerCase() !== colorHex.toLowerCase()) {
                jobs.push(CanvasAPI.setColor(id, color.value));
                if (hero) { hero.style.backgroundColor = color.value; hero.dataset.commonsOrig = color.value; }
              }
              await Promise.all(jobs);
              const images = { ...s.cardImages };
              if (img.value.trim()) images[id] = img.value.trim(); else delete images[id];
              const hidden = new Set(s.hiddenCourses);
              hide.checked ? hidden.add(id) : hidden.delete(id);
              await Commons.save({ cardImages: images, hiddenCourses: [...hidden], cardNicknames: { ...s.cardNicknames, [id]: nn } });
              if (nn !== current) card.querySelectorAll(".ic-DashboardCard__header-title span, .ic-DashboardCard__header-title").forEach((t) => { if (!t.children.length) t.textContent = nn; });
              status.textContent = "Saved.";
              setTimeout(close, 500);
            } catch (err) {
              status.textContent = "Couldn't save to Canvas: " + err.message;
            }
          },
        }, "Save")));
    document.body.append(panel);
    nick.focus();
    panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  function addLinkCards(s) {
    document.querySelectorAll(".commons-link-card").forEach((n) => n.remove());
    const box = document.querySelector(".ic-DashboardCard__box");
    if (!box || !s.cardLinks?.length) return;
    for (const l of s.cardLinks) {
      if (!/^https?:\/\//.test(l.url || "")) continue;
      box.append(h("a", { class: "commons-link-card", href: l.url, target: "_blank", rel: "noopener" },
        h("div", { class: "commons-link-card__hero", style: { background: l.color || "#285843" } }),
        h("div", { class: "commons-link-card__body" }, h("strong", {}, l.title || l.url), h("span", {}, new URL(l.url).hostname))));
    }
  }

  function layoutCss(s) {
    let css = `.commons-hidden { display: none !important; }`;
    if (s.cardColumns) css += `.ic-DashboardCard__box { display: grid !important; grid-template-columns: repeat(${s.cardColumns}, minmax(0, 1fr)); gap: 20px; }
.ic-DashboardCard__box > *, .ic-DashboardCard { width: auto !important; margin: 0 !important; }`;
    if (s.cardHideImages) css += `.ic-DashboardCard__header_image { background-image: none !important; } .ic-DashboardCard__header_hero { opacity: 1 !important; }`;
    if (s.cardStyle === "condensed") css += `.ic-DashboardCard__header_image, .ic-DashboardCard__header_hero { height: 64px !important; } .ic-DashboardCard__header_content { padding: 8px 12px !important; } .ic-DashboardCard__action-container { display: none !important; }`;
    if (s.cardStyle === "minimal") css += `.ic-DashboardCard__header_image, .ic-DashboardCard__header_hero { height: 8px !important; } .ic-DashboardCard__header_content { padding: 12px 14px !important; } .ic-DashboardCard__action-container { display: none !important; } .commons-grade { top: 18px !important; }`;
    return css;
  }

  feature("dashboard-cards", {
    keys: KEYS,
    match: (p) => p.isDashboard,
    async run(s) {
      styleTag("commons-card-layout", layoutCss(s));
      const first = await waitFor(".ic-DashboardCard");
      if (!first) return;
      await loadData();
      const apply = () => {
        observer?.disconnect();
        document.querySelectorAll(".ic-DashboardCard").forEach((c) => decorate(c, Commons.settings));
        addLinkCards(Commons.settings);
        observe();
      };
      const observe = () => {
        const target = document.querySelector("#DashboardCard_Container") || document.querySelector("#dashboard") || document.body;
        let t;
        observer = new MutationObserver((muts) => {
          if (muts.every((m) => [...m.addedNodes].every((n) => n.nodeType !== 1 || n.className?.toString().includes("commons")))) return;
          clearTimeout(t); t = setTimeout(apply, 120);
        });
        observer.observe(target, { childList: true, subtree: true });
      };
      reapply = apply;
      apply();
    },
    cleanup() {
      reapply = null;
      observer?.disconnect();
      styleTag("commons-card-layout", "");
      document.querySelectorAll(".commons-grade, .commons-card-todo, .commons-link-card, .commons-card-edit").forEach((n) => n.remove());
      document.querySelectorAll(".commons-hidden").forEach((n) => n.classList.remove("commons-hidden"));
      document.querySelectorAll(".ic-DashboardCard__header_hero[data-commons-orig]").forEach((hero) => {
        hero.style.backgroundColor = hero.dataset.commonsOrig; hero.style.backgroundImage = "";
      });
    },
  });

  // Planner refreshes when tasks are completed elsewhere.
  window.addEventListener("commons:planner-changed", async () => {
    data = null;
    CanvasAPI.clear();
    if (reapply) { await loadData(); reapply(); }
  });
})();
