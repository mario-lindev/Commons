/* Commons for Canvas — content-script core.
 * Detects Canvas, loads settings and runs each registered feature.
 * Features register with Commons.feature(name, { match, run, cleanup, keys }). */
(function () {
  if (window.__commonsLoaded) return;
  window.__commonsLoaded = true;

  const features = [];
  const state = { settings: null, running: new Set() };

  function isCanvas() {
    return (
      !!document.querySelector("#application.ic-app, body.ic-app, #application[class*='ic-app']") ||
      !!document.querySelector('link[href*="instructure"], script[src*="instructure"]') ||
      /instructure\.com$/.test(location.hostname)
    );
  }

  const page = {
    path: location.pathname,
    get isDashboard() { return /^\/?$/.test(location.pathname) || location.pathname === "/dashboard"; },
    get isGrades() { return /^\/grades\/?$/.test(location.pathname); },
    get isCourseGrades() { return /^\/courses\/\d+\/grades/.test(location.pathname); },
    get courseId() { return (location.pathname.match(/^\/courses\/(\d+)/) || [])[1] || null; },
  };

  // ---------- DOM helpers ----------
  // Turn extension-authored SVG markup into nodes without innerHTML (Firefox's add-on review prefers this).
  function svgNode(markup) {
    const doc = new DOMParser().parseFromString(markup.includes("xmlns") ? markup : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'), "image/svg+xml");
    return document.importNode(doc.documentElement, true);
  }

  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") for (const [sk, sv] of Object.entries(v)) sk.startsWith("--") ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.append(svgNode(v)); // extension-authored SVG only, parsed rather than injected
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
    return el;
  }

  function waitFor(selector, timeout = 15000) {
    return new Promise((resolve) => {
      const found = document.querySelector(selector);
      if (found) return resolve(found);
      const obs = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) { obs.disconnect(); resolve(el); }
      });
      obs.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(() => { obs.disconnect(); resolve(null); }, timeout);
    });
  }

  function styleTag(id, css) {
    let el = document.getElementById(id);
    if (!css) { el?.remove(); return; }
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      (document.head || document.documentElement).append(el);
    }
    if (el.textContent !== css) el.textContent = css;
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- date helpers ----------
  function relativeDue(date) {
    const d = new Date(date);
    const now = new Date();
    const diff = d - now;
    const day = 864e5;
    const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const days = Math.round((startOf(d) - startOf(now)) / day);
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (diff < 0) {
      const ago = Math.abs(days);
      return { label: ago === 0 ? `Overdue · ${time}` : `${ago}d overdue`, tone: "overdue" };
    }
    if (diff < 3600e3) return { label: `In ${Math.max(1, Math.round(diff / 60e3))} min`, tone: "soon" };
    if (days === 0) return { label: `Today ${time}`, tone: "soon" };
    if (days === 1) return { label: `Tomorrow ${time}`, tone: "near" };
    if (days < 7) return { label: `${d.toLocaleDateString([], { weekday: "short" })} ${time}`, tone: "near" };
    return { label: d.toLocaleDateString([], { month: "short", day: "numeric" }), tone: "far" };
  }

  // Grades round to the nearest whole percent, .5 up, so 89.5 counts as 90.
  const roundPct = (pct) => Math.floor(Number(pct) + 0.5 + 1e-9);
  // The lowest percent that rounds up to a cut-off or goal.
  const reaches = (min) => Math.ceil(Number(min)) - 0.5;
  function letterFor(pct, scale) {
    if (pct == null || isNaN(pct)) return null;
    const row = [...scale].sort((a, b) => b.min - a.min).find((r) => roundPct(pct) >= r.min);
    return row || scale[scale.length - 1];
  }

  // ---------- feature registry ----------
  function feature(name, def) { features.push({ name, ...def }); }

  async function runFeature(f, settings, changedKeys) {
    if (f.keys && changedKeys && !f.keys.some((k) => changedKeys.includes(k))) return;
    try {
      const wants = f.enabled ? f.enabled(settings) : true;
      const matches = f.match ? f.match(page) : true;
      if (state.running.has(f.name) && f.cleanup && (!wants || !matches || changedKeys)) {
        f.cleanup(settings);
        state.running.delete(f.name);
      }
      if (wants && matches) {
        await f.run(settings, page);
        state.running.add(f.name);
      }
    } catch (err) {
      console.warn(`[Commons] ${f.name} failed:`, err);
    }
  }

  async function boot() {
    state.settings = await CommonsSettings.getAll();
    // Early, render-blocking style features run before the DOM is ready to avoid flashes.
    for (const f of features.filter((x) => x.early)) runFeature(f, state.settings);
    // Frames (rich-content editor, previews) only get styling, never widgets.
    if (window !== window.top) return;
    const ready = () => {
      if (!isCanvas()) {
        // Not Canvas: undo anything an early feature injected.
        for (const f of features) if (state.running.has(f.name)) f.cleanup?.(state.settings);
        return;
      }
      document.documentElement.classList.add("commons-on");
      for (const f of features.filter((x) => !x.early)) runFeature(f, state.settings);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
    else ready();

    CommonsSettings.onChange((patch) => {
      Object.assign(state.settings, patch);
      const keys = Object.keys(patch);
      for (const f of features) runFeature(f, state.settings, keys);
    });
  }

  window.Commons = {
    feature, h, waitFor, styleTag, escapeHtml, relativeDue, letterFor, roundPct, reaches, page,
    get settings() { return state.settings; },
    save: (patch) => { Object.assign(state.settings, patch); return CommonsSettings.set(patch); },
    boot,
  };
})();
