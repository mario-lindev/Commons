/* Commons app: icons, formatting and safe HTML helpers. */
(function () {
  const P = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ICONS = {
    overview: P("M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z"),
    tasks: P("M8 5h9M8 10h9M8 15h9") + P("m3 5 1 1 2-2M3 10l1 1 2-2M3 15l1 1 2-2"),
    calendar: P("M3.5 5.5h13v11h-13zM3.5 9h13M7 3v4M13 3v4"),
    courses: P("M3 4.5c2.5-1 4.5-1 7 .8 2.5-1.8 4.5-1.8 7-.8v11c-2.5-1-4.5-1-7 .8-2.5-1.8-4.5-1.8-7-.8zM10 5.3v11"),
    grades: P("M2 7.5 10 4l8 3.5-8 3.5z") + P("M5.5 9.2V13c0 1 2 2.3 4.5 2.3s4.5-1.3 4.5-2.3V9.2"),
    notes: P("M5 2.5h7l3.5 3.5v11.5H5z") + P("M11.5 2.5V6.5H15.5M7.5 10h5M7.5 13h5"),
    appearance: P("M10 2.5a7.5 7.5 0 1 0 0 15c1 0 1.4-.6 1.4-1.2 0-.4-.2-.7-.4-1-.2-.3-.4-.6-.4-1 0-.7.6-1.2 1.3-1.2h1.6a4 4 0 0 0 4-4C17.5 5.4 14.2 2.5 10 2.5z") + '<circle cx="6.5" cy="9" r="1.1" fill="currentColor"/><circle cx="9.5" cy="6" r="1.1" fill="currentColor"/><circle cx="13.2" cy="7" r="1.1" fill="currentColor"/>',
    settings: P("M3 6h8M15 6h2M3 14h2M9 14h8") + '<circle cx="13" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="7" cy="14" r="2" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    inbox: P("M3 11.5V16h14v-4.5M3 11.5 5.2 4h9.6l2.2 7.5M3 11.5h4.2c.3 1.3 1.4 2 2.8 2s2.5-.7 2.8-2H17"),
    search: P("M8.8 15a6.2 6.2 0 1 0 0-12.4 6.2 6.2 0 0 0 0 12.4zM13.3 13.3 17.5 17.5"),
    plus: P("M10 4v12M4 10h12"),
    check: P("m4 10.5 4 4 8-9"),
    chevron: P("m8 5 5 5-5 5"),
    left: P("m12 5-5 5 5 5"),
    close: P("M5 5l10 10M15 5 5 15"),
    external: P("M11 3.5h5.5V9M16.5 3.5 9 11M14 12.5v4H3.5V6h4"),
    refresh: P("M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.7h-3.7"),
    clock: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/>' + P("M10 6v4l2.5 2"),
    flag: P("M5 17V3.5M5 4h9l-2 3.5 2 3.5H5"),
    leaf: P("M4 16c0-7 4-11.5 12.5-12-.3 8.5-5 12.5-12 12zM4 16l6-6"),
    play: P("M6.5 4.5v11l9-5.5z"),
    pause: P("M7 4.5v11M13 4.5v11"),
    canvas: P("M3.5 4h13v12h-13zM3.5 8h13"),
    collapse: P("M8 4H4v12h4M12 7l-3 3 3 3"),
    expand: P("M8 4H4v12h4M10 7l3 3-3 3"),
    megaphone: P("M3.5 8v4h3l6 3.5v-11L6.5 8zM15.5 8.5v3"),
    trash: P("M4.5 6h11M8 6V4h4v2M6 6l.7 10h6.6L14 6"),
    sparkle: P("M10 2.5 11.6 8 17 10l-5.4 2L10 17.5 8.4 12 3 10l5.4-2z"),
    download: P("M10 3v9M6 8.5l4 4 4-4M4 16h12"),
    link: P("M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-1 1M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l1-1"),
    sun: '<circle cx="10" cy="10" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/>' + P("M10 2.5v1.6M10 15.9v1.6M2.5 10h1.6M15.9 10h1.6M4.7 4.7l1.1 1.1M14.2 14.2l1.1 1.1M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1"),
    grip: '<g fill="currentColor"><circle cx="7.5" cy="5" r="1.3"/><circle cx="12.5" cy="5" r="1.3"/><circle cx="7.5" cy="10" r="1.3"/><circle cx="12.5" cy="10" r="1.3"/><circle cx="7.5" cy="15" r="1.3"/><circle cx="12.5" cy="15" r="1.3"/></g>',
    up: P("M10 16V4M5 9l5-5 5 5"),
    down: P("M10 4v12M5 11l5 5 5-5"),
    widen: P("M3 10h14M6 7l-3 3 3 3M14 7l3 3-3 3"), narrow: P("M2.5 10H8M5.5 7.5 8 10l-2.5 2.5M17.5 10H12M14.5 7.5 12 10l2.5 2.5"),
    swap: P("M4 7h12M13 4l3 3-3 3M16 13H4M7 10l-3 3 3 3"),
    eye: P("M2.5 10s2.7-5.5 7.5-5.5 7.5 5.5 7.5 5.5-2.7 5.5-7.5 5.5S2.5 10 2.5 10z") + '<circle cx="10" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    eyeOff: P("M3 3l14 14M8.3 4.8A8 8 0 0 1 10 4.5c4.8 0 7.5 5.5 7.5 5.5a13 13 0 0 1-2.2 2.9M5.4 6.4A13 13 0 0 0 2.5 10s2.7 5.5 7.5 5.5a7.6 7.6 0 0 0 3.3-.8M8.4 8.4a2.3 2.3 0 0 0 3.2 3.2"),
    layout: P("M3.5 3.5h13v13h-13zM3.5 8h13M9 8v8.5"),
    arrowRight: P("M4 10h12M11 5l5 5-5 5"),
    target: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    moon: P("M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z"),
  };
  function icon(name, size = 18) {
    const s = document.createElement("span");
    s.className = "i";
    s.setAttribute("aria-hidden", "true");
    const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="${size}" height="${size}">${ICONS[name] || ""}</svg>`, "image/svg+xml");
    s.append(document.importNode(doc.documentElement, true));
    return s;
  }

  // ---------- formatting ----------
  const DAY = 864e5;
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const dayDiff = (d) => Math.round((startOfDay(d) - startOfDay(new Date())) / DAY);
  const time = (d) => new Date(d).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  function dueLabel(d) {
    if (!d) return { day: "No date", time: "", tone: "none" };
    const diff = dayDiff(d);
    const past = new Date(d) < Date.now();
    if (past && diff < 0) return { day: diff === -1 ? "Yesterday" : `${-diff} days ago`, time: time(d), tone: "overdue" };
    if (diff === 0) return { day: "Today", time: time(d), tone: past ? "overdue" : "today" };
    if (diff === 1) return { day: "Tomorrow", time: time(d), tone: "soon" };
    if (diff < 7) return { day: new Date(d).toLocaleDateString([], { weekday: "long" }), time: time(d), tone: "week" };
    return { day: new Date(d).toLocaleDateString([], { month: "short", day: "numeric" }), time: time(d), tone: "later" };
  }
  function minutes(m) {
    if (!m) return "0m";
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h}h${r ? ` ${r}m` : ""}` : `${r}m`;
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  }
  const TYPE_LABEL = { assignment: "Assignment", quiz: "Quiz", discussion_topic: "Discussion", wiki_page: "Page", calendar_event: "Event", planner_note: "To-do", task: "My task", assessment_request: "Peer review" };
  const typeLabel = (t) => TYPE_LABEL[t] || "Item";
  function initials(code) {
    const parts = String(code || "").replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/);
    return ((parts[0] || "?").slice(0, 3)).toUpperCase();
  }

  // ---------- safe HTML: rebuild Canvas-authored HTML from an allowlist ----------
  const ALLOWED = new Set(["P", "BR", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "U", "A", "H2", "H3", "H4", "H5", "BLOCKQUOTE", "CODE", "PRE", "SPAN", "DIV", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "IMG", "HR", "SUB", "SUP"]);
  function sanitize(html) {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    const frag = document.createDocumentFragment();
    const walk = (node, out) => {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) { out.append(n.textContent); continue; }
        if (n.nodeType !== 1) continue;
        if (!ALLOWED.has(n.tagName)) { if (!["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM"].includes(n.tagName)) walk(n, out); continue; }
        const el = document.createElement(n.tagName.toLowerCase());
        if (n.tagName === "A") {
          try {
            const u = new URL(n.getAttribute("href") || "", location.origin);
            if (/^https?:$/.test(u.protocol)) { el.href = u.href; el.target = "_blank"; el.rel = "noopener noreferrer"; }
          } catch {}
        }
        if (n.tagName === "IMG") {
          try {
            const u = new URL(n.getAttribute("src") || "", location.origin);
            if (u.protocol !== "https:" && u.origin !== location.origin) continue;
            el.src = u.href; el.alt = n.getAttribute("alt") || ""; el.loading = "lazy";
          } catch { continue; }
        }
        walk(n, el);
        out.append(el);
      }
    };
    walk(doc.body, frag);
    return frag;
  }

  function tint(color, pct) { return `color-mix(in oklab, ${color} ${pct}%, var(--c-surface))`; }

  // Build SVG without innerHTML.
  const SVGNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs = {}, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }

  window.CommonsUIKit = { svg, icon, ICONS, dueLabel, minutes, greeting, typeLabel, initials, sanitize, tint, dayDiff, startOfDay, DAY, time };
})();
