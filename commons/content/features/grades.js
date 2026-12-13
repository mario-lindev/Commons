/* Grades: GPA calculator (weighted + cumulative), what-if scores and grade goals. All free. */
(function () {
  const { feature, h, waitFor, letterFor } = Commons;

  // ---------------- course level, read from the course's name ----------------
  // Honors, AP and IB classes count on a 5-4-3-1-0 scale; everything else on 4-3-2-1-0.
  const LEVELS = { regular: "Regular", honors: "Honors", ap: "AP", ib: "IB" };
  function levelOf(...names) {
    let honors = false;
    for (const raw of names) {
      const n = String(raw || "").replace(/_/g, " ");
      if (/\bA\.P\.|\bAP(?:USH|ES|CS[AP]?|WH|EH|HUG|LANG|LIT|GOV|BIO|CHEM|STATS?|CALC|PHYS?)?\b|\badvanced placement\b/i.test(n)) return "ap";
      if (/\bI\.B\.|\bIB\b|\binternational baccalaureate\b/i.test(n)) return "ib";
      if (/\bhonou?rs?\b(?!\s+(?:society|roll|code|council))|\bhons?\b|\bhnrs?\b|\(H\)/i.test(n)) honors = true;
      // "English 10H" or "Chemistry H", but not "Period H" or a teacher's initial after the dash.
      const title = n.split(/\s[-–—|:]\s|,/)[0];
      if (/\b\d{1,2}H\b/.test(title) || (/\S\s+H(?=\s|$)/.test(title) && !/\b(?:period|per|pd|block|room|rm|section|sec|group|day)\.?\s+H\b/i.test(title))) honors = true;
    }
    return honors ? "honors" : "regular";
  }
  // A 4-point value on the class's own scale: A, B and C gain a point in Honors/AP/IB; D and F don't.
  const pointsOn = (points, level) => (points == null ? null : level === "regular" || level === "none" || points < 2 ? points : points + 1);
  // The school's own letter wins; otherwise the percent is looked up in the scale.
  function rowFor(letter, pct, scale) {
    const l = String(letter || "").trim().toUpperCase().replace("−", "-");
    return (l && (scale.find((r) => r.letter.toUpperCase() === l) || scale.find((r) => r.letter.toUpperCase() === l[0] && /^[A-F][+-]?$/.test(l)))) || letterFor(pct, scale);
  }

  // ---------------- grade maths ----------------
  function groupScore(group, overrides) {
    let rows = [];
    for (const a of group.assignments || []) {
      if (a.omit_from_final_grade || !a.points_possible && !(a.id in overrides)) continue;
      const sub = a.submission || {};
      if (sub.excused) continue;
      const score = a.id in overrides ? overrides[a.id] : sub.score;
      if (score == null || score === "") continue;
      rows.push({ id: a.id, score: Number(score), possible: Number(a.points_possible) || 0 });
    }
    const rules = group.rules || {};
    const never = new Set((rules.never_drop || []).map(String));
    const droppable = () => rows.filter((r) => !never.has(String(r.id)) && r.possible > 0).sort((x, y) => x.score / x.possible - y.score / y.possible);
    for (let i = 0; i < (rules.drop_lowest || 0) && rows.length > 1; i++) { const d = droppable()[0]; if (d) rows = rows.filter((r) => r !== d); }
    for (let i = 0; i < (rules.drop_highest || 0) && rows.length > 1; i++) { const d = droppable().pop(); if (d) rows = rows.filter((r) => r !== d); }
    const earned = rows.reduce((s, r) => s + r.score, 0);
    const possible = rows.reduce((s, r) => s + r.possible, 0);
    return { earned, possible, pct: possible ? (earned / possible) * 100 : null };
  }

  function totalScore(groups, weighted, overrides = {}) {
    if (weighted) {
      let wsum = 0, acc = 0;
      for (const g of groups) {
        const r = groupScore(g, overrides);
        if (r.pct == null || !g.group_weight) continue;
        wsum += g.group_weight; acc += g.group_weight * r.pct;
      }
      return wsum ? acc / wsum : null;
    }
    let e = 0, p = 0;
    for (const g of groups) { const r = groupScore(g, overrides); e += r.earned; p += r.possible; }
    return p ? (e / p) * 100 : null;
  }

  // Uniform percentage needed on every ungraded assignment to reach `target`.
  function neededFor(target, groups, weighted, overrides) {
    const pending = [];
    for (const g of groups) for (const a of g.assignments || []) {
      if (a.omit_from_final_grade || a.submission?.excused || !a.points_possible) continue;
      if (a.id in overrides || a.submission?.score != null) continue;
      pending.push(a);
    }
    if (!pending.length) return { none: true };
    const at = (x) => totalScore(groups, weighted, { ...overrides, ...Object.fromEntries(pending.map((a) => [a.id, (a.points_possible * x) / 100])) });
    if (at(0) >= target) return { pct: 0, count: pending.length };
    if (at(300) < target) return { impossible: true, count: pending.length };
    let lo = 0, hi = 300;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; at(mid) >= target ? (hi = mid) : (lo = mid); }
    return { pct: hi, count: pending.length };
  }

  // ---------------- GPA ----------------
  // Older versions had a "not counted" level; that is now 0 credits.
  const creditsOf = (s, id) => (s.gpaWeights?.[id] === "none" ? 0 : s.gpaCredits?.[id] ?? 1);
  function saveCredits(id, credits) {
    const s = Commons.settings, w = { ...s.gpaWeights };
    delete w[id];
    return Commons.save({ gpaCredits: { ...s.gpaCredits, [id]: credits }, gpaWeights: w });
  }

  function gpaRows(courses, s) {
    return courses
      .filter((c) => !c.access_restricted_by_date && c.enrollments?.some((e) => e.type === "student"))
      .map((c) => {
        const e = c.enrollments.find((x) => x.type === "student");
        const pct = e.computed_current_score ?? e.current_period_computed_current_score;
        const id = String(c.id);
        const weight = levelOf(c.name, c.original_name, c.course_code, s.cardNicknames?.[id]);
        const credits = creditsOf(s, id);
        const row = rowFor(e.computed_current_grade, pct, s.gpaScale);
        return { id, name: c.course_code || c.name, pct, letter: row?.letter, points: pct == null ? null : row?.points, weight, credits };
      });
  }

  function computeGpa(rows, s) {
    let pts = 0, wpts = 0, cr = 0;
    for (const r of rows) {
      if (r.points == null || r.weight === "none" || !r.credits) continue;
      pts += r.points * r.credits;
      wpts += pointsOn(r.points, r.weight) * r.credits;
      cr += r.credits;
    }
    const gpa = cr ? wpts / cr : null;         // each class on its own scale
    const unweighted = cr ? pts / cr : null;   // every class on the 4-point scale
    const prior = s.gpaPrior || { gpa: 0, credits: 0 };
    const pc = Number(prior.credits) || 0;
    const cumulative = cr + pc ? (wpts + (Number(prior.gpa) || 0) * pc) / (cr + pc) : null;
    return { gpa, unweighted, cumulative, credits: cr };
  }

  function gpaPanel(courses, s, compact) {
    const rows = gpaRows(courses, s);
    const wrap = h("section", { class: `commons-gpa commons-widget ${compact ? "is-compact" : ""}`, "aria-label": "GPA calculator" });
    const paint = () => {
      const g = computeGpa(rows, Commons.settings);
      const fmt = (n) => (n == null ? "–" : n.toFixed(2));
      wrap.querySelector(".commons-gpa__stats").replaceChildren(
        stat("Term GPA", fmt(g.gpa)), stat("Unweighted", fmt(g.unweighted)), stat("Cumulative", fmt(g.cumulative)));
    };
    const stat = (label, val) => h("div", { class: "commons-stat" }, h("span", {}, label), h("strong", {}, val));
    wrap.append(h("header", { class: "commons-widget__head" }, h("h2", {}, "GPA calculator"),
      compact ? h("a", { href: "/grades", class: "commons-link-btn" }, "Details →") : null), h("div", { class: "commons-gpa__stats" }));
    if (!compact) {
      const table = h("table", { class: "commons-table" },
        h("thead", {}, h("tr", {}, h("th", {}, "Course"), h("th", {}, "Grade"), h("th", {}, "Points"), h("th", {}, "Credits"), h("th", {}, "Level"))));
      const body = h("tbody");
      for (const r of rows) {
        const credits = h("input", { type: "number", min: 0, max: 10, step: 0.5, value: r.credits, "aria-label": `${r.name} credits` });
        credits.addEventListener("input", () => { r.credits = Number(credits.value) || 0; saveCredits(r.id, r.credits); paint(); });
        body.append(h("tr", {}, h("td", {}, r.name), h("td", {}, r.pct == null ? "–" : `${r.letter} · ${Number(r.pct).toFixed(1)}%`), h("td", {}, r.points == null ? "–" : pointsOn(r.points, r.weight).toFixed(1)), h("td", {}, credits), h("td", {}, LEVELS[r.weight])));
      }
      table.append(body);
      const prior = Commons.settings.gpaPrior || { gpa: 0, credits: 0 };
      const pg = h("input", { type: "number", min: 0, max: 5, step: 0.01, value: prior.gpa, "aria-label": "Previous cumulative GPA" });
      const pc = h("input", { type: "number", min: 0, step: 1, value: prior.credits, "aria-label": "Previous credits" });
      const savePrior = () => { Commons.save({ gpaPrior: { gpa: Number(pg.value) || 0, credits: Number(pc.value) || 0 } }); paint(); };
      pg.addEventListener("input", savePrior); pc.addEventListener("input", savePrior);
      wrap.append(table, h("div", { class: "commons-gpa__prior" }, h("label", {}, "Previous GPA ", pg), h("label", {}, "Previous credits ", pc),
        h("span", { class: "commons-hint" }, "Edit the letter scale in Commons settings → Grades.")));
    }
    paint();
    return wrap;
  }

  feature("gpa-grades-page", {
    keys: ["gpaCalculator", "gpaScale"],
    match: (p) => p.isGrades,
    enabled: (s) => s.gpaCalculator,
    async run(s) {
      const content = await waitFor("#content");
      const courses = await CanvasAPI.courses();
      document.querySelector(".commons-gpa")?.remove();
      content.prepend(gpaPanel(courses, s, false));
    },
    cleanup() { document.querySelector(".commons-gpa")?.remove(); },
  });

  feature("gpa-dashboard", {
    keys: ["gpaCalculator", "gpaScale", "gpaCredits", "gpaWeights", "gpaPrior"],
    match: (p) => p.isDashboard,
    enabled: (s) => s.gpaCalculator,
    async run(s) {
      await waitFor("#commons-sidebar, #right-side", 10000);
      const courses = await CanvasAPI.courses();
      document.querySelector(".commons-gpa")?.remove();
      const host = document.getElementById("commons-sidebar") || document.querySelector("#right-side");
      host?.append(gpaPanel(courses, s, true));
    },
    cleanup() { document.querySelector(".commons-gpa")?.remove(); },
  });

  // ---------------- What-if + goals on a course grades page ----------------
  feature("what-if", {
    keys: ["whatIfGrades", "gpaScale"],
    match: (p) => p.isCourseGrades,
    enabled: (s) => s.whatIfGrades,
    async run(s, page) {
      const anchor = await waitFor("#grades_summary, #content");
      const cid = page.courseId;
      const [groups, course] = await Promise.all([
        CanvasAPI.assignmentGroups(cid),
        CanvasAPI.request(`/courses/${cid}`),
      ]);
      const weighted = !!course.apply_assignment_group_weights;
      const overrides = {};
      document.querySelector(".commons-whatif")?.remove();

      const totalEl = h("strong", { class: "commons-whatif__total" });
      const realTotal = totalScore(groups, weighted);
      const goalIn = h("input", { type: "number", min: 0, max: 150, step: 0.5, placeholder: "90", "aria-label": "Target grade percent" });
      const goalOut = h("p", { class: "commons-whatif__goal-out", role: "status" });
      const paint = () => {
        const t = totalScore(groups, weighted, overrides);
        const l = letterFor(t, Commons.settings.gpaScale);
        totalEl.textContent = t == null ? "–" : `${t.toFixed(2)}% ${l ? "· " + l.letter : ""}`;
        const diff = t != null && realTotal != null ? t - realTotal : 0;
        totalEl.dataset.delta = Math.abs(diff) > 0.005 ? `${diff > 0 ? "+" : ""}${diff.toFixed(2)}` : "";
        const target = Number(goalIn.value);
        if (!goalIn.value) goalOut.textContent = "Enter a target to see the average you need on remaining work.";
        else {
          const r = neededFor(target, groups, weighted, overrides);
          goalOut.textContent = r.none ? "Every assignment is already graded — no work left to change the outcome."
            : r.impossible ? `Out of reach: even perfect scores on the ${r.count} remaining assignments won't get you to ${target}%.`
            : r.pct === 0 ? `You're already set: ${target}% is locked in even with zeros on what's left.`
            : `You need an average of ${r.pct.toFixed(1)}% on the ${r.count} remaining assignment${r.count === 1 ? "" : "s"}.`;
        }
      };
      goalIn.addEventListener("input", paint);

      const body = h("div", { class: "commons-whatif__groups" });
      for (const g of groups) {
        const gr = h("span", { class: "commons-whatif__gpct" });
        const sec = h("details", { class: "commons-whatif__group" },
          h("summary", {}, h("span", {}, g.name), weighted ? h("span", { class: "commons-hint" }, `${g.group_weight || 0}%`) : null, gr));
        const list = h("ul");
        for (const a of g.assignments || []) {
          if (a.omit_from_final_grade) continue;
          const sub = a.submission || {};
          const input = h("input", { type: "number", step: "any", min: 0, placeholder: sub.score != null ? String(sub.score) : "—", "aria-label": `What-if score for ${a.name}` });
          input.addEventListener("input", () => {
            if (input.value === "") delete overrides[a.id]; else overrides[a.id] = Number(input.value);
            li.classList.toggle("is-whatif", input.value !== "");
            updateGroup(); paint();
          });
          const li = h("li", {}, h("a", { href: a.html_url }, a.name),
            sub.excused ? h("span", { class: "commons-tag" }, "Excused") : null,
            h("span", { class: "commons-whatif__score" }, input, h("span", {}, ` / ${a.points_possible ?? 0}`)));
          list.append(li);
        }
        const updateGroup = () => { const r = groupScore(g, overrides); gr.textContent = r.pct == null ? "–" : `${r.pct.toFixed(1)}%`; };
        updateGroup();
        sec.append(list);
        body.append(sec);
      }
      const panel = h("section", { class: "commons-whatif commons-widget", "aria-label": "What-if grades" },
        h("header", { class: "commons-widget__head" }, h("h2", {}, "What-if & goals"),
          h("button", { type: "button", class: "commons-link-btn", onclick: () => {
            for (const k of Object.keys(overrides)) delete overrides[k];
            panel.querySelectorAll(".commons-whatif__score input").forEach((i) => { i.value = ""; i.closest("li").classList.remove("is-whatif"); });
            body.querySelectorAll("details").forEach((d, i) => { const r = groupScore(groups[i], {}); d.querySelector(".commons-whatif__gpct").textContent = r.pct == null ? "–" : `${r.pct.toFixed(1)}%`; });
            paint();
          } }, "Reset")),
        h("div", { class: "commons-whatif__summary" }, h("div", {}, h("span", {}, "Projected total"), totalEl),
          h("label", { class: "commons-whatif__goal" }, "Target %", goalIn)),
        goalOut,
        h("p", { class: "commons-hint" }, `Type a score next to any assignment to try it out. ${weighted ? "Group weights" : "Total points"} are applied like Canvas does; nothing is submitted.`),
        body);
      (anchor.id === "grades_summary" ? anchor.parentElement : anchor).prepend(panel);
      paint();
    },
    cleanup() { document.querySelector(".commons-whatif")?.remove(); },
  });

  window.CommonsGrades = { totalScore, neededFor, computeGpa, levelOf, pointsOn, rowFor, creditsOf, saveCredits, LEVELS };
})();
