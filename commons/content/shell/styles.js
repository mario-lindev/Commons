/* Commons app stylesheet (shadow root). The familiar productivity-app look, at Todoist / Linear /
 * Things 3 craft. Every colour comes from --c-* theme tokens so all themes restyle it. */
window.CommonsShellCSS = String.raw`
:host { all: initial; }
[hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
.app {
  --rail-w: 240px; --r-sm: 6px; --r-md: 8px; --r-lg: 12px;
  --ease: cubic-bezier(.16, 1, .3, 1);
  --ok: #1a7f37; --danger: #d1242f; --danger-soft: color-mix(in oklab, #d1242f 10%, var(--c-surface));
  --check: color-mix(in oklab, var(--c-muted) 55%, var(--c-surface));
  --shadow-sm: 0 1px 2px rgba(31, 35, 40, .06);
  --shadow-lg: 0 16px 48px rgba(31, 35, 40, .16), 0 2px 6px rgba(31, 35, 40, .06);
  font: 400 14px/20px var(--c-font, "Inter"), system-ui, -apple-system, "Segoe UI", sans-serif;
  font-feature-settings: "cv11", "ss01"; color: var(--c-ink); -webkit-font-smoothing: antialiased; letter-spacing: -.003em;
}
.app.dark { --ok: #57c272; --danger: #ff7b72; --danger-soft: color-mix(in oklab, #ff7b72 14%, var(--c-surface)); --shadow-lg: 0 16px 48px rgba(0,0,0,.5), 0 2px 6px rgba(0,0,0,.3); }
.app.collapsed { --rail-w: 64px; }
button, input, select, textarea { font: inherit; color: inherit; letter-spacing: inherit; }
button { cursor: pointer; }
a { color: var(--c-accent); text-decoration: none; text-underline-offset: 3px; }
a:hover { text-decoration: underline; }
::selection { background: color-mix(in oklab, var(--c-accent) 22%, transparent); }
input, textarea { caret-color: var(--c-accent); }
:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.i { display: inline-grid; place-items: center; flex: none; line-height: 0; }
h1, h2, h3, h4, p { margin: 0; }
* { scrollbar-width: thin; scrollbar-color: color-mix(in oklab, var(--c-muted) 35%, transparent) transparent; }

/* ---------- sidebar ---------- */
.rail { position: fixed; left: 0; top: 0; bottom: 0; width: var(--rail-w); z-index: 3; pointer-events: auto; background: var(--c-rail); color: var(--c-railInk);
  border-right: 1px solid var(--c-railLine); display: flex; flex-direction: column; padding: 0 12px 12px; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; }
.rail::-webkit-scrollbar { display: none; }
.brand { height: 56px; flex: none; display: flex; align-items: center; gap: 8px; padding: 0 8px; border: 0; background: none; color: inherit; font-weight: 700; font-size: 15px; letter-spacing: -.015em; text-align: left; }
.brand__mark { width: 24px; height: 24px; border-radius: var(--r-sm); background: var(--c-accent); color: var(--c-accentInk); display: grid; place-items: center; flex: none; }
.nav { display: grid; gap: 2px; list-style: none; margin: 0; padding: 0; }
.nav__item { display: flex; align-items: center; gap: 12px; width: 100%; height: 32px; padding: 0 8px; border: 0; border-radius: var(--r-sm); background: none;
  color: var(--c-railMuted); font-weight: 500; font-size: 14px; text-align: left; white-space: nowrap; text-decoration: none !important; transition: background .15s, color .15s; }
.nav__item:hover { background: var(--c-railHover); color: var(--c-railInk); }
.nav__item[aria-current="page"] { background: var(--c-railActive); color: var(--c-railInk); box-shadow: 0 0 0 1px var(--c-railLine), var(--shadow-sm); }
.nav__item[aria-current="page"] .i { color: var(--c-accent); }
.nav__label { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.count { margin-left: auto; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; font-size: 12px; line-height: 20px; text-align: center; color: var(--c-railMuted); font-variant-numeric: tabular-nums; }
.count.hot { background: color-mix(in oklab, var(--c-accent) 14%, var(--c-railActive)); color: var(--c-accent); font-weight: 600; }
.rail__section { padding: 24px 8px 8px; font-size: 12px; line-height: 16px; font-weight: 600; color: var(--c-railMuted); }
.cdot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dot); }
.course-link .cdot { margin: 0 4px; }
.rail__spacer { flex: 1; min-height: 16px; }
.user { display: flex; align-items: center; gap: 12px; height: 48px; padding: 8px 4px 0 8px; margin-top: 8px; border-top: 1px solid var(--c-railLine); }
.avatar { width: 24px; height: 24px; border-radius: 50%; background: var(--c-railInk); color: var(--c-rail); display: grid; place-items: center; font-size: 11px; font-weight: 600; flex: none; overflow: hidden; text-decoration: none !important; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.user__text { min-width: 0; flex: 1; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--c-railInk); }
.user .iconbtn { color: var(--c-railMuted); }
.user .iconbtn:hover { background: var(--c-railHover); color: var(--c-railInk); }
.collapsed .nav__label, .collapsed .brand__text, .collapsed .rail__section, .collapsed .user__text, .collapsed .count { display: none; }
.collapsed .nav__item, .collapsed .brand { justify-content: center; padding: 0; }
.collapsed .course-link .cdot { margin: 0; }
.collapsed .user { flex-direction: column; height: auto; gap: 8px; padding: 12px 0 0; }

/* ---------- stage ---------- */
.stage { position: fixed; top: 0; right: 0; bottom: 0; left: var(--rail-w); z-index: 2; pointer-events: auto; background: var(--c-bg); display: flex; flex-direction: column; }
.app:not(.open) .stage { visibility: hidden; pointer-events: none; }
.top { display: flex; align-items: center; gap: 12px; padding: 0 32px; height: 56px; flex: none; background: var(--c-surface); border-bottom: 1px solid var(--c-line); }
.crumbs { display: flex; align-items: center; gap: 6px; font-size: 14px; color: var(--c-muted); min-width: 0; margin-right: auto; }
.crumbs strong { color: var(--c-ink); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.crumbs button { border: 0; background: none; padding: 0; color: inherit; }
.crumbs button:hover { color: var(--c-ink); }
.searchbtn { display: flex; align-items: center; gap: 8px; width: 288px; height: 32px; padding: 0 6px 0 10px; border-radius: var(--r-md); border: 1px solid var(--c-line);
  background: var(--c-surface); color: var(--c-muted); font-size: 13px; transition: border-color .15s; }
.searchbtn:hover { border-color: color-mix(in oklab, var(--c-muted) 45%, var(--c-line)); }
.searchbtn span:nth-child(2) { flex: 1; text-align: left; }
kbd { padding: 0 6px; border: 1px solid var(--c-line); border-radius: 4px; background: var(--c-raised); font: 500 11px/18px var(--c-font, "Inter"), system-ui, sans-serif; color: var(--c-muted); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--r-md); border: 0;
  background: var(--c-accent); color: var(--c-accentInk); font-weight: 500; font-size: 13px; white-space: nowrap; text-decoration: none !important;
  box-shadow: inset 0 -1px 0 rgba(0, 0, 0, .12); transition: filter .15s, transform .1s var(--ease), background .15s; }
.btn:hover { filter: brightness(1.07); }
.btn:active { transform: translateY(1px) scale(.98); }
.btn.ghost { background: var(--c-surface); color: var(--c-ink); box-shadow: 0 0 0 1px var(--c-line), var(--shadow-sm); }
.btn.ghost:hover { background: var(--c-raised); filter: none; }
.btn.small { height: 28px; padding: 0 10px; font-size: 12.5px; }
.btn[disabled] { opacity: .5; pointer-events: none; }
.iconbtn { width: 28px; height: 28px; border-radius: var(--r-sm); border: 0; background: transparent; color: var(--c-muted); display: inline-grid; place-items: center; flex: none; transition: background .15s, color .15s; }
.iconbtn:hover { background: var(--c-raised); color: var(--c-ink); }
.iconbtn:active { transform: scale(.94); }
.view { flex: 1; overflow-y: auto; overflow-x: hidden; }
.page { padding: 32px; max-width: 1240px; margin: 0 auto; display: grid; gap: 24px; align-content: start; }
.hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.hero h1 { font-size: 28px; line-height: 36px; font-weight: 700; letter-spacing: -.022em; color: var(--c-ink); }
.hero p, .sub { margin-top: 4px; color: var(--c-muted); font-size: 14px; }
.sub b { font-weight: 500; color: var(--c-ink); }
.sub .late { color: var(--danger); font-weight: 500; }
.dotsep { margin: 0 6px; color: color-mix(in oklab, var(--c-muted) 50%, transparent); }
.banner { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: var(--r-md); background: var(--c-raised); color: var(--c-ink2); font-size: 13px; border: 1px solid var(--c-line); }
.banner.error { background: var(--danger-soft); border-color: color-mix(in oklab, var(--danger) 30%, var(--c-line)); color: var(--c-ink); }

.linkbtn { border: 0; background: none; color: var(--c-muted); font-weight: 500; font-size: 13px; display: inline-flex; gap: 4px; align-items: center; padding: 4px 0; text-decoration: none !important; }
.linkbtn:hover { color: var(--c-ink); }
.card { background: var(--c-surface); border: 1px solid var(--c-line); border-radius: var(--r-lg); }
.card__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px 10px; }
.card__head h3 { font-size: 14px; line-height: 20px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
.card__head h3 small { font-size: 12px; color: var(--c-muted); font-weight: 400; }
.card__head .meta { font-size: 12px; color: var(--c-muted); }
.card__body { padding: 0 16px 16px; }
.muted { color: var(--c-muted); }
.small { font-size: 12.5px; }
.empty { padding: 32px 16px; text-align: center; color: var(--c-muted); display: grid; gap: 4px; justify-items: center; list-style: none; }
.empty strong { color: var(--c-ink); font-size: 14px; font-weight: 600; }
.empty .i { color: color-mix(in oklab, var(--c-muted) 60%, transparent); margin-bottom: 4px; }
.grid-main { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 32px; align-items: start; }
.stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-content: start; }
@media (max-width: 1180px) { .grid-main { grid-template-columns: minmax(0, 1fr) 288px; gap: 24px; } }
@media (max-width: 1000px) { .grid-main { grid-template-columns: 1fr; } }

/* ---------- tabs ---------- */
.tabs { position: relative; display: flex; gap: 24px; border-bottom: 1px solid var(--c-line); align-items: center; flex-wrap: wrap; }
.card > .tabs { padding: 0 16px; }
.tab { height: 40px; display: flex; align-items: center; gap: 8px; border: 0; background: none; padding: 0; font-weight: 500; font-size: 14px; color: var(--c-muted); margin-bottom: -1px;
  border-bottom: 2px solid transparent; transition: color .15s; }
.tab:hover { color: var(--c-ink); }
.tab[aria-selected="true"] { color: var(--c-ink); border-bottom-color: var(--c-ink); }
.tabs.ink .tab[aria-selected="true"] { border-bottom-color: transparent; }
.tabs__ink { position: absolute; left: 0; bottom: -1px; height: 2px; width: 0; background: var(--c-ink); border-radius: 2px; pointer-events: none; }
.tab .count { margin: 0; color: var(--c-muted); background: var(--c-raised); font-size: 12px; font-weight: 500; }
.tabs .spacer { flex: 1; }
.select { height: 28px; border-radius: var(--r-sm); border: 1px solid var(--c-line); background: var(--c-surface); padding: 0 8px; font-size: 13px; font-weight: 500; color: var(--c-ink2); }
.select:hover { border-color: color-mix(in oklab, var(--c-muted) 45%, var(--c-line)); }

/* ---------- task rows ---------- */
.rows { list-style: none; margin: 0; padding: 0; position: relative; z-index: 0; }
.group-label { display: flex; align-items: center; gap: 8px; height: 40px; margin-top: 12px; padding: 0 8px; font-size: 12px; font-weight: 600; color: var(--c-muted); list-style: none; }
.group-label span { font-weight: 400; font-variant-numeric: tabular-nums; }
.group-label.late { color: var(--danger); }
.row { position: relative; display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 8px; border-top: 1px solid var(--c-line); cursor: pointer; }
.row::before { content: ""; position: absolute; inset: 1px -4px 0; border-radius: var(--r-md); background: var(--c-raised); opacity: 0; transition: opacity .12s; z-index: -1; }
.row:hover::before { opacity: 1; }
.row.selected::before { opacity: 1; background: var(--c-soft); }
.check { position: relative; width: 18px; height: 18px; flex: none; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--check); display: grid; place-items: center; }
.check svg { width: 18px; height: 18px; overflow: visible; }
.check .ring { fill: transparent; stroke: currentColor; stroke-width: 1.5; transition: stroke .15s, fill .15s; }
.check .tick { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 12; stroke-dashoffset: 12; opacity: 0; transition: opacity .12s, stroke-dashoffset .2s var(--ease); }
.check:hover { color: var(--c-accent); }
.check:hover .tick { opacity: .55; stroke-dashoffset: 0; }
.row.late .check { color: var(--danger); }
.check[aria-checked="true"] { color: var(--c-accent); }
.check[aria-checked="true"] .ring { fill: var(--c-accent); stroke: var(--c-accent); }
.check[aria-checked="true"] .tick { stroke: var(--c-accentInk); stroke-dashoffset: 0; opacity: 1; }
.check::after { content: ""; position: absolute; inset: -11px; border-radius: 50%; }
.row__text { flex: 1; min-width: 0; }
.row__title { font-weight: 500; color: var(--c-ink); display: flex; align-items: center; gap: 8px; min-width: 0; }
.row__title > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row.done .row__title > span:first-child { text-decoration: line-through; text-decoration-color: color-mix(in oklab, var(--c-muted) 70%, transparent); color: var(--c-muted); }
.row__meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; line-height: 16px; color: var(--c-muted); margin-top: 2px; }
.row__meta .cdot { width: 6px; height: 6px; }
.row__meta .sep { color: color-mix(in oklab, var(--c-muted) 45%, transparent); }
.row__meta .late { color: var(--danger); }
.row__meta .today { color: var(--c-accent); font-weight: 500; }
.row__meta .i { color: var(--c-muted); }
.pill { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 8px; border-radius: 4px; background: var(--c-raised); color: var(--c-ink2); font-size: 11px; font-weight: 600; flex: none; }
.pill.missing { background: var(--danger-soft); color: var(--danger); }

.addrow-btn { display: flex; align-items: center; gap: 16px; width: 100%; height: 48px; padding: 0 8px; border: 0; border-top: 1px solid var(--c-line); background: none; color: var(--c-muted); font-weight: 500; text-align: left; }
.addrow-btn .i { width: 18px; color: var(--c-accent); }
.addrow-btn:hover { color: var(--c-accent); }
.addrow { display: grid; grid-template-columns: minmax(0, 1fr) 200px 150px auto auto; gap: 8px; padding: 12px 8px; border-top: 1px solid var(--c-line); align-items: center; }
.input, .textarea { width: 100%; min-height: 32px; border-radius: var(--r-md); border: 1px solid var(--c-line); background: var(--c-surface); padding: 6px 10px; color: var(--c-ink); font-size: 13.5px; transition: border-color .15s, box-shadow .15s; }
.input::placeholder, .textarea::placeholder { color: color-mix(in oklab, var(--c-muted) 80%, transparent); }
.input:focus, .textarea:focus { outline: none; border-color: var(--c-accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--c-accent) 18%, transparent); }
.textarea { resize: vertical; min-height: 112px; line-height: 1.55; }

.card .rows { padding: 0 12px 8px; }
.card .group-label { margin-top: 4px; }
@media (max-width: 860px) { .addrow { grid-template-columns: 1fr 1fr; } .addrow .input:first-child { grid-column: 1 / -1; }  .searchbtn { width: 32px; padding: 0; justify-content: center; } .searchbtn span:nth-child(2), .searchbtn kbd { display: none; } }

/* ---------- calendar card ---------- */
.mcal { padding: 12px 16px 16px; }
.mcal__head { display: flex; align-items: center; justify-content: space-between; height: 28px; margin-bottom: 8px; font-weight: 600; }
.mcal__head > span:last-child { display: flex; gap: 2px; }
.mcal__grid { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
.mcal__dow { height: 24px; font-size: 11px; font-weight: 500; color: var(--c-muted); line-height: 24px; }
.mcal__day { position: relative; height: 36px; border: 0; background: none; padding: 0; display: grid; place-items: center; font-size: 13px; color: var(--c-ink); font-variant-numeric: tabular-nums; }
.mcal__day span { width: 32px; height: 32px; line-height: 32px; border-radius: var(--r-md); transition: background .12s; }
.mcal__day:hover span { background: var(--c-raised); }
.mcal__day.other { color: color-mix(in oklab, var(--c-muted) 55%, transparent); }
.mcal__day.today span { background: var(--c-accent); color: var(--c-accentInk); font-weight: 600; }
.mcal__day b { position: absolute; bottom: 3px; left: 50%; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: var(--c-accent); }
.mcal__day b.late { background: var(--danger); }
.mcal__day.today b { background: var(--c-accentInk); bottom: 5px; }

/* ---------- grades card ---------- */
.gl { display: block; width: 100%; padding: 8px 0; border: 0; background: none; text-align: left; }
.gl:first-child { padding-top: 0; }
.gl:last-child { padding-bottom: 0; }
.gl__row { display: flex; align-items: center; gap: 8px; font-weight: 500; }
.gl__row b { margin-left: auto; font-weight: 600; }
.gl__row em { width: 52px; text-align: right; font-style: normal; color: var(--c-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.gl:hover .gl__row > span:nth-child(2) { color: var(--c-accent); }

/* ---------- announcements ---------- */
.announce { display: grid; gap: 2px; padding: 12px 0; border-top: 1px solid var(--c-line); text-decoration: none !important; color: inherit; }
.announce:first-child { border-top: 0; padding-top: 0; }
.announce:hover strong { color: var(--c-accent); }
.announce strong { font-size: 14px; font-weight: 500; color: var(--c-ink); }

/* ---------- GPA ---------- */
.stat-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; }
.stat { padding: 16px; border-radius: var(--r-lg); background: var(--c-surface); border: 1px solid var(--c-line); display: grid; gap: 4px; }
.stat span { font-size: 12px; font-weight: 500; color: var(--c-muted); }
.stat--split { gap: 2px; }
.stat--split > div { display: flex; align-items: baseline; gap: 8px; }
.stat--split > div + div strong { font-size: 18px; line-height: 24px; color: var(--c-ink2); }
.stat strong { font-size: 24px; line-height: 32px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; color: var(--c-ink); }
.table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.table th { text-align: left; font-size: 12px; font-weight: 500; color: var(--c-muted); padding: 10px 16px; border-bottom: 1px solid var(--c-line); }
.table td { padding: 10px 16px; border-bottom: 1px solid var(--c-line); vertical-align: middle; font-variant-numeric: tabular-nums; }
.table tr:last-child td { border-bottom: 0; }
.table tbody tr:hover td { background: color-mix(in oklab, var(--c-raised) 60%, transparent); }
.table .input, .table .select { min-height: 28px; height: 28px; }

.skeleton { background: linear-gradient(90deg, var(--c-raised) 25%, color-mix(in oklab, var(--c-raised) 40%, var(--c-surface)) 50%, var(--c-raised) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite linear; border-radius: var(--r-md); }
@keyframes shimmer { to { background-position: -200% 0; } }

/* ---------- task details ---------- */
.row { flex-wrap: wrap; }
.row__more { opacity: 0; transition: opacity .12s, transform .2s var(--ease); }
.row:hover .row__more, .row__more:focus-visible, .row.open .row__more { opacity: 1; }
.row.open .row__more { transform: rotate(90deg); }
.row.open::before { opacity: 1; }
.row__badges { display: inline-flex; gap: 4px; margin-left: 2px; }
.row__badges:empty { display: none; }
.badge { display: inline-flex; align-items: center; gap: 3px; height: 16px; padding: 0 5px; border-radius: 4px; background: var(--c-raised); color: var(--c-ink2); font-size: 11px; font-weight: 500; font-variant-numeric: tabular-nums; }
.row:hover .badge, .row.open .badge { background: var(--c-surface); }
.detail { flex-basis: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 8px 0 8px 34px; cursor: default; }
.detail__col { display: grid; gap: 8px; align-content: start; }
.detail__label { font-size: 12px; font-weight: 500; color: var(--c-muted); }
.detail__col .detail__label + * { margin-bottom: 4px; }
.detail .input { background: var(--c-surface); }
.detail textarea.input { resize: vertical; min-height: 72px; font: inherit; font-size: 13px; }
.detail__actions { display: flex; gap: 8px; flex-wrap: wrap; }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.steps:empty { display: none; }
.step { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.step label { flex: 1; display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13.5px; }
.step input { width: 15px; height: 15px; accent-color: var(--c-accent); margin: 0; }
.step.done span { color: var(--c-muted); text-decoration: line-through; }
.step .iconbtn { width: 24px; height: 24px; opacity: 0; }
.step:hover .iconbtn, .step .iconbtn:focus-visible { opacity: 1; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { height: 28px; padding: 0 10px; border-radius: 99px; border: 1px solid var(--c-line); background: var(--c-surface); color: var(--c-ink2); font-size: 12.5px; font-weight: 500; transition: background .12s, border-color .12s, color .12s; }
.chip:hover { border-color: color-mix(in oklab, var(--c-ink) 25%, var(--c-line)); color: var(--c-ink); }
.chip[aria-checked="true"] { background: var(--c-accent); border-color: var(--c-accent); color: var(--c-accentInk); }
@media (max-width: 760px) { .detail { grid-template-columns: 1fr; padding-left: 0; } }

/* ---------- what-if ---------- */
.wi { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 24px; align-items: start; margin-top: 16px; }
.wi__courses { display: grid; gap: 2px; position: sticky; top: 16px; }
.wi__course { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 0; border-radius: var(--r-md); background: none; color: var(--c-ink2); font-weight: 500; text-align: left; }
.wi__course:hover { background: var(--c-raised); color: var(--c-ink); }
.wi__course[aria-current="true"] { background: var(--c-surface); color: var(--c-ink); box-shadow: 0 0 0 1px var(--c-line), var(--shadow-sm); }
.wi__cname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wi__cgrade { color: var(--c-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
.wi__dotedit { width: 6px; height: 6px; border-radius: 50%; background: var(--c-accent); flex: none; }
.wi__panel .card__head h3 { display: flex; align-items: center; gap: 8px; }
.wi__summary { display: grid; grid-template-columns: 1fr 1fr 1.4fr; border-top: 1px solid var(--c-line); border-bottom: 1px solid var(--c-line); }
.wi__stat { display: grid; align-content: start; gap: 2px; padding: 14px 16px; }
.wi__stat + .wi__stat { border-left: 1px solid var(--c-line); }
.wi__stat > span:first-child { font-size: 12px; font-weight: 500; color: var(--c-muted); }
.wi__big { font-size: 28px; line-height: 36px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.wi__sub { font-size: 13px; color: var(--c-muted); font-variant-numeric: tabular-nums; white-space: pre; }
.wi__sub.up { color: var(--ok); }
.wi__sub.down { color: var(--danger); }
.wi__goalin { display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 18px; color: var(--c-muted); }
.wi__goal { width: 88px; font-size: 18px; font-weight: 600; height: 40px; font-variant-numeric: tabular-nums; }
.wi__answer { margin: 4px 0 0; font-size: 13px; line-height: 18px; color: var(--c-muted); }
.wi__answer.good { color: var(--c-ink); }
.wi__answer.bad { color: var(--danger); }
.wi__hint { display: flex; justify-content: space-between; gap: 12px; padding: 10px 16px; font-size: 12.5px; color: var(--c-muted); }
.wi__groups { display: grid; }
.wi__group { border-top: 1px solid var(--c-line); }
.wi__ghead { display: flex; align-items: baseline; gap: 8px; padding: 14px 16px 6px; }
.wi__ghead .muted { font-size: 12px; }
.wi__gpct { margin-left: auto; font-weight: 600; font-variant-numeric: tabular-nums; }
.wi__rows { list-style: none; margin: 0; padding: 0 8px 10px; }
.wi__row { display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 8px; border-radius: var(--r-md); }
.wi__row:hover { background: var(--c-raised); }
.wi__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--c-ink); }
.wi__name:hover { color: var(--c-accent); }
.wi__state { font-size: 12px; color: var(--c-muted); }
.wi__out { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--c-muted); font-variant-numeric: tabular-nums; min-width: 132px; justify-content: flex-end; }
.wi__score { width: 72px; height: 30px; min-height: 30px; text-align: right; font-variant-numeric: tabular-nums; }
.wi__row.edited .wi__score { border-color: var(--c-accent); background: color-mix(in oklab, var(--c-accent) 8%, var(--c-surface)); color: var(--c-ink); font-weight: 600; }
.wi__row.ungraded .wi__score::placeholder { opacity: .6; }
@media (max-width: 900px) { .wi { grid-template-columns: 1fr; } .wi__courses { position: static; display: flex; overflow-x: auto; } .wi__course { flex: none; } .wi__summary { grid-template-columns: 1fr 1fr; } .wi__goalbox { grid-column: 1 / -1; border-left: 0 !important; border-top: 1px solid var(--c-line); } }

.gpa { display: grid; gap: 16px; margin-top: 16px; }
.gpa .stat-row { margin: 0; }

/* ---------- focus ---------- */
.focus { display: grid; justify-items: center; gap: 24px; max-width: 520px; margin: 8px auto 0; }
.seg { display: inline-flex; padding: 3px; gap: 2px; border-radius: var(--r-md); background: var(--c-raised); }
.seg button { height: 30px; padding: 0 14px; border: 0; border-radius: 6px; background: none; color: var(--c-muted); font-weight: 500; font-size: 13px; transition: background .15s, color .15s; }
.seg button:hover { color: var(--c-ink); }
.seg button[aria-checked="true"] { background: var(--c-surface); color: var(--c-ink); box-shadow: 0 0 0 1px var(--c-line), var(--shadow-sm); }
.focus__dial { position: relative; width: 280px; height: 280px; }
.focus__dial .ring { width: 100%; height: 100%; transform: rotate(-90deg); }
.ring__track { fill: none; stroke: var(--c-raised); stroke-width: 10; }
.ring__prog { fill: none; stroke: var(--c-accent); stroke-width: 10; stroke-linecap: round; transition: stroke-dashoffset 1s linear; }
.focus__center { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 4px; padding: 0 48px; }
.focus__time { font-size: 56px; line-height: 64px; font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.focus__center span { font-size: 13px; color: var(--c-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.focus__controls { display: flex; gap: 8px; }
.btn.big { height: 40px; padding: 0 20px; font-size: 14px; }
.focus__opts { width: 100%; }
.focus__opts .select { max-width: 260px; }
.inline { display: inline-flex; align-items: center; gap: 8px; }
.count.focus-time { font-variant-numeric: tabular-nums; background: color-mix(in oklab, var(--c-accent) 14%, transparent); color: var(--c-accent); }
@media (prefers-reduced-motion: reduce) { .ring__prog, .row__more { transition: none; } }

.field__text .font-sample { font-size: 16px; line-height: 22px; color: var(--c-ink); margin-top: 6px; }
.field__text .font-note { font-size: 12px; line-height: 16px; color: var(--c-muted); max-width: 340px; }
.modal .select optgroup { font-weight: 600; }


/* ---------- layout: compact, no-brand, single column ---------- */
.app.nobrand .rail > .nav:first-child { margin-top: 12px; }
.app.compact .page { padding: 24px; gap: 16px; }
.app.compact .row { min-height: 44px; padding: 4px 8px; }
.app.compact .nav__item { height: 28px; }
.app.compact .stack { gap: 16px; }
.app.compact .card__head { padding: 10px 14px 6px; }
.grid-main.solo { grid-template-columns: minmax(0, 1fr); }
.grid-main.solo > .stack[data-col="side"] { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.hcol { min-height: 40px; }
.hcol[data-col="main"] { grid-template-columns: repeat(auto-fit, minmax(max(270px, calc(50% - 12px)), 1fr)); }
.hcol[data-col="main"] > .full { grid-column: 1 / -1; }
.hcol > * { min-width: 0; }

/* ---------- customize home ---------- */
.seg.small button { height: 24px; padding: 0 10px; font-size: 12px; }
.customizing .hcol { border: 1.5px dashed var(--c-line); border-radius: var(--r-lg); padding: 10px; min-height: 120px; }
.hs { display: grid; gap: 6px; border-radius: var(--r-lg); cursor: grab; }
.hs > :not(.hs__bar) { pointer-events: none; user-select: none; }
.hs.dragging { opacity: .35; }
.hs__bar { display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 4px 0 8px; border-radius: var(--r-md); background: var(--c-raised); font-size: 12.5px; color: var(--c-ink2); }
.hs__bar strong { flex: 1; font-weight: 600; }
.hs__grip { color: var(--c-muted); display: inline-grid; cursor: grab; }
.hs__acts { display: inline-flex; gap: 2px; }
.hs__acts .iconbtn { width: 24px; height: 24px; }
.hs__acts .iconbtn:disabled { opacity: .3; pointer-events: none; }
.hs { position: relative; grid-template-rows: auto 1fr; grid-template-columns: minmax(0, 1fr); }
.drop-x::before, .drop-y::before { content: ""; position: absolute; background: var(--c-accent); border-radius: 3px; }
.drop-x::before { left: -10px; top: 0; bottom: 0; width: 3px; }
.drop-y::before { top: -10px; left: 0; right: 0; height: 3px; }
.hs__to { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px; border: 0; border-radius: var(--r-sm); background: none; color: var(--c-ink2); font: inherit; font-size: 12px; font-weight: 500; white-space: nowrap; }
.hs__to:hover { background: var(--c-surface); color: var(--c-accent); }
.hs__zone { grid-column: 1 / -1; display: grid; place-items: center; min-height: 56px; border-radius: var(--r-md); color: var(--c-muted); font-size: 12.5px; text-align: center; padding: 0 12px; transition: background .15s, color .15s; }
.hs__zone.on { background: color-mix(in oklab, var(--c-accent) 12%, transparent); color: var(--c-accent); box-shadow: inset 0 0 0 1.5px var(--c-accent); }
.customizing .grid-main { align-items: stretch; }
.customizing .hs-todo { max-height: 240px; overflow: hidden; -webkit-mask-image: linear-gradient(#000 65%, transparent); mask-image: linear-gradient(#000 65%, transparent); }
.hs__empty { padding: 24px 16px; color: var(--c-muted); font-size: 13px; text-align: center; }
.hs__tray { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 14px; border-radius: var(--r-lg); background: color-mix(in oklab, var(--c-accent) 7%, var(--c-surface)); border: 1px solid color-mix(in oklab, var(--c-accent) 22%, var(--c-line)); font-size: 13px; }
.hs__hint { color: var(--c-ink2); flex: 1; min-width: 200px; }
.hs__hidden { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.hs__hidden .chip { display: inline-flex; align-items: center; gap: 4px; height: 26px; }

/* ---------- this week ---------- */
.wk__nav { display: inline-flex; align-items: center; gap: 2px; }
.wk__days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; padding: 0 12px; }
.wk__day { display: grid; justify-items: center; gap: 2px; padding: 6px 0 8px; border: 1px solid transparent; border-radius: var(--r-md); background: none; color: var(--c-ink2); transition: background .15s, border-color .15s; }
.wk__day:hover { background: var(--c-raised); }
.wk__day[aria-selected="true"] { background: var(--c-raised); border-color: var(--c-line); color: var(--c-ink); }
.wk__day.past { opacity: .55; }
.wk__day.past[aria-selected="true"] { opacity: 1; }
.wk__dow { font-size: 10.5px; font-weight: 600; color: var(--c-muted); text-transform: uppercase; }
.wk__num { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; }
.wk__day.today .wk__num { background: var(--c-accent); color: var(--c-accentInk); }
.wk__load { display: flex; flex-direction: column-reverse; gap: 2px; height: 26px; justify-content: flex-start; }
.wk__load i { display: block; width: 16px; height: 4px; border-radius: 2px; background: var(--dot); }
.wk__load i.done { background: transparent; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--dot) 60%, transparent); }
.wk__day.heavy .wk__dow { color: var(--danger); }
.wk__list { padding: 10px 16px 4px; }
.wk__label { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--c-muted); margin-bottom: 4px; }
.wk__label strong { color: var(--c-ink); font-weight: 600; }
.wk__list ul { list-style: none; margin: 0; padding: 0; display: grid; }
.wk__item { display: grid; grid-template-columns: 18px 1fr; column-gap: 10px; align-items: center; padding: 7px 0; border-top: 1px solid var(--c-line); }
.wk__item:first-child { border-top: 0; }
.wk__title { font-size: 13.5px; font-weight: 500; color: var(--c-ink); text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
a.wk__title:hover { color: var(--c-accent); }
.wk__meta { grid-column: 2; display: flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--c-muted); min-width: 0; }
.wk__meta .cdot { width: 6px; height: 6px; }
.wk__item.done .wk__title { color: var(--c-muted); text-decoration: line-through; }
.wk__empty { font-size: 13px; color: var(--c-muted); padding: 8px 0; }
.wk__foot { display: grid; gap: 6px; padding: 10px 16px 14px; font-size: 12px; color: var(--c-ink2); }
.wk__bar { height: 5px; border-radius: 5px; background: var(--c-raised); overflow: hidden; }
.wk__bar i { display: block; height: 100%; background: var(--c-accent); border-radius: inherit; transition: width .5s; }

/* ---------- quick note ---------- */
.qn__text { width: 100%; min-height: 110px; resize: vertical; border: 0; outline: 0; background: transparent; color: var(--c-ink); font: inherit; font-size: 14px; line-height: 21px; padding: 0; }
.qn__text::placeholder { color: var(--c-muted); }
.qn__foot { display: flex; justify-content: flex-end; border-top: 1px solid var(--c-line); padding-top: 8px; margin-top: 6px; }
.qn { display: flex; flex-direction: column; }
.qn .card__body { flex: 1; display: flex; flex-direction: column; }
.qn .qn__text { flex: 1; }
.qn .card__head h3 .i { color: var(--c-accent); }

/* ---------- GPA trend + term goal ---------- */
.gt { display: grid; gap: 4px; }
.gt svg { width: 100%; height: auto; display: block; overflow: visible; }
.gt__goal { stroke: color-mix(in oklab, var(--c-accent) 45%, var(--c-line)); stroke-dasharray: 5 4; }
.gt__goaltext { font-size: 10px; font-weight: 600; fill: var(--c-accent); }
.gt__term { fill: none; stroke: var(--c-accent); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; }
.gt__cum { fill: none; stroke: var(--c-muted); stroke-width: 1.6; stroke-dasharray: 4 3; }
.gt__dot { fill: var(--c-surface); stroke: var(--c-accent); stroke-width: 2; }
.gt__dot.now { fill: var(--c-accent); }
.gt__val { font-size: 10.5px; font-weight: 600; fill: var(--c-ink); font-variant-numeric: tabular-nums; }
.gt__axis { display: flex; gap: 8px; font-size: 11px; color: var(--c-muted); }
.gt__legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11.5px; color: var(--c-ink2); margin-top: 4px; }
.gt__legend { align-items: center; }
.gt__legend .seg { margin-left: auto; }
.gt__legend span { display: inline-flex; align-items: center; gap: 6px; }
.gt__legend i { width: 14px; height: 0; border-top: 2px solid var(--c-accent); }
.gt__legend i.cum { border-top: 2px dashed var(--c-muted); }
.tgoal, .gtrend { gap: 12px; }
.tgoal__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.tgoal__head h3 { font-size: 15px; font-weight: 650; color: var(--c-ink); }
.tgoal__form { display: flex; gap: 6px; align-items: center; }
.tgoal__form .input { width: 100px; height: 30px; }
.tgoal__main { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 24px; }
.tgoal__main > div:first-child { display: grid; }
.tgoal__progress { flex: 1 1 170px; display: grid; gap: 6px; padding-bottom: 12px; }
.tgoal__labels { display: flex; gap: 8px; white-space: nowrap; justify-content: space-between; font-size: 12.5px; color: var(--c-muted); }
.tgoal__labels b { color: var(--c-ink); font-weight: 600; }
.tgoal__plan { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.tgoal__plan button { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 99px; border: 1px solid var(--c-line); background: var(--c-surface); font: inherit; font-size: 12.5px; color: var(--c-ink2); }
.tgoal__plan button:hover { border-color: color-mix(in oklab, var(--c-accent) 40%, var(--c-line)); color: var(--c-ink); }
.tgoal__plan b { color: var(--c-accent); font-weight: 600; }
.tgoal__plan em { font-style: normal; color: var(--c-muted); font-size: 11.5px; }
.lvl { display: inline-block; margin-right: 8px; padding: 2px 8px; border-radius: 99px; background: var(--c-raised); color: var(--c-ink2); font-size: 12px; font-weight: 600; }
.lvl.adv { background: color-mix(in oklab, var(--c-accent) 13%, transparent); color: var(--c-accent); }
.gpa .table tr.off td:not(:last-child) { opacity: .45; }
.gpa__note { padding: 10px 16px 14px; font-size: 12.5px; color: var(--c-muted); }
.terms .table input { height: 30px; }
.terms__state { text-align: right; white-space: nowrap; }

/* ---------- to-do as cards ---------- */
.rows.cards { display: grid; gap: 8px; margin-top: 8px; }
.rows.cards .group-label { margin-top: 8px; }
.rows.cards .row { border: 1px solid var(--c-line); border-radius: var(--r-lg); background: var(--c-surface); padding: 12px 12px 12px 16px; align-items: flex-start; transition: border-color .15s, box-shadow .15s, transform .15s; }
.rows.cards .row:hover { border-color: color-mix(in oklab, var(--c-ink) 18%, var(--c-line)); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
.rows.cards .row .row__text { flex: 1; min-width: 0; display: flex; flex-direction: column-reverse; }
.rows.cards .row .row__title { font-size: 15px; font-weight: 600; }
.rows.cards .row .row__meta { margin: 0 0 2px; }
.rows.cards .row .row__text { order: 1; } .rows.cards .row .check { order: 2; margin-top: 2px; } .rows.cards .row .row__del { order: 3; } .rows.cards .row .row__more { order: 4; } .rows.cards .row .detail { order: 5; }
.rows.cards .row.late { border-left: 3px solid var(--danger); }
.rows.cards .row.done { opacity: .6; }
.rows.cards .detail { flex-basis: 100%; }

/* ---------- focus card ---------- */
.fcard__body { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 16px 16px; }
.fcard__body > div { display: grid; }
.fcard__time { font-size: 30px; line-height: 36px; font-weight: 700; letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--c-ink); }

/* ---------- grades overview ---------- */
.gov { display: grid; gap: 24px; margin-top: 16px; }
.gtiles { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: stretch; }
.gtile { position: relative; display: grid; align-content: start; gap: 2px; padding: 18px 20px; text-align: left; border-radius: var(--r-lg); border: 1px solid var(--c-line); background: var(--c-surface); color: inherit; font: inherit; overflow: hidden; }
button.gtile { cursor: pointer; transition: border-color .15s, box-shadow .15s, transform .15s; }
button.gtile:hover { border-color: color-mix(in oklab, var(--c-accent) 40%, var(--c-line)); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
button.gtile::after { content: ""; position: absolute; right: -36px; bottom: -36px; width: 110px; height: 110px; border-radius: 50%; background: radial-gradient(circle, color-mix(in oklab, var(--c-accent) 16%, transparent), transparent 70%); }
.gtile__label { font-size: 12.5px; font-weight: 500; color: var(--c-muted); }
.gtile__num { font-size: 48px; line-height: 56px; font-weight: 700; letter-spacing: -.04em; font-variant-numeric: tabular-nums; color: var(--c-ink); }
.gtile--wide .gtile__num { font-size: 32px; line-height: 40px; }
.gtile__sub { font-size: 12.5px; color: var(--c-ink2); }
.gtile__sub .up { color: var(--ok); font-weight: 600; }
.gtile__sub .down { color: var(--danger); font-weight: 600; }
.gtile--wide { grid-template-columns: 190px 1fr; align-items: center; gap: 16px; }
.gtile__row > div { display: grid; gap: 2px; }
.gtile__chart .spark__axis { display: none; }
.gov__head { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.gov__head h2 { font-size: 18px; line-height: 24px; font-weight: 650; letter-spacing: -.015em; color: var(--c-ink); }
.gcards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.gcard { --cc: var(--c-accent); position: relative; display: grid; gap: 10px; padding: 16px; border-radius: var(--r-lg); border: 1px solid var(--c-line); background: var(--c-surface); cursor: pointer; transition: border-color .15s, box-shadow .2s, transform .2s; }
.gcard::before { content: ""; position: absolute; inset: 0 0 auto; height: 3px; border-radius: var(--r-lg) var(--r-lg) 0 0; background: var(--cc); opacity: .85; }
.gcard:hover { border-color: color-mix(in oklab, var(--cc) 45%, var(--c-line)); box-shadow: var(--shadow-sm); transform: translateY(-2px); }
.gcard:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.gcard__top { display: flex; align-items: center; gap: 8px; }
.gcard__name { flex: 1; min-width: 0; font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--c-ink); }
.gcard__score { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.gcard__score > div { display: grid; }
.gcard__pct { font-size: 28px; line-height: 34px; font-weight: 700; letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--c-ink); }
.gcard__lbl { font-size: 12px; color: var(--c-muted); }
.gcard__sub { display: flex; align-items: center; gap: 8px; min-height: 18px; }
.gcard__sub .linkbtn { font-size: 12px; }
button.gcard__pct.edit { justify-self: start; padding: 0; border: 0; border-bottom: 1.5px dashed color-mix(in oklab, var(--c-accent) 55%, transparent); background: none; font-family: inherit; cursor: text; }
button.gcard__pct.edit:hover { color: var(--c-accent); border-bottom-style: solid; }
.gcard__pctin { width: 116px; height: 36px; font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.wiall { position: sticky; top: 8px; z-index: 3; display: grid; gap: 12px; padding: 14px 18px 16px; border-color: color-mix(in oklab, var(--c-accent) 35%, var(--c-line)); background: color-mix(in oklab, var(--c-accent) 5%, var(--c-surface)); box-shadow: var(--shadow-sm); }
.wiall__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; min-height: 30px; }
.wiall__head h3 { font-size: 15px; font-weight: 650; color: var(--c-ink); }
.wiall__head p { font-size: 12.5px; color: var(--c-muted); }
.wiall__stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.wiall__stat { display: grid; grid-template-columns: auto 1fr; column-gap: 8px; align-items: baseline; }
.wiall__stat span { grid-column: 1 / -1; font-size: 12px; color: var(--c-muted); }
.wiall__stat strong { font-size: 24px; line-height: 30px; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; color: var(--c-ink); }
.wiall__stat em { font-style: normal; font-size: 12px; font-weight: 500; color: var(--c-muted); }
.wiall__stat em.up { color: var(--ok); font-weight: 600; }
.wiall__stat em.down { color: var(--danger); font-weight: 600; }
.gcard__letter { min-width: 48px; height: 44px; padding: 0 10px; display: grid; place-items: center; border-radius: var(--r-md); font-size: 24px; font-weight: 700; letter-spacing: -.02em;
  color: color-mix(in oklab, var(--cc) 78%, var(--c-ink)); background: color-mix(in oklab, var(--cc) 13%, transparent); }
.gcard.wi-on .gcard__pct { color: var(--c-accent); }
.gcard.wi-on .gcard__lbl { color: var(--c-accent); font-weight: 500; }
.gcard.wi-on { border-color: color-mix(in oklab, var(--c-accent) 40%, var(--c-line)); }
.spark { position: relative; display: grid; gap: 2px; }
.spark__hair { stroke: color-mix(in oklab, var(--c-ink) 30%, transparent); stroke-width: 1; opacity: 0; }
.spark__mark { stroke: var(--c-surface); stroke-width: 2; opacity: 0; }
.spark.on .spark__hair, .spark.on .spark__mark { opacity: 1; }
.spark__tip { position: absolute; transform: translate(-50%, calc(-100% - 10px)); display: none; gap: 6px; align-items: baseline; padding: 4px 8px; border-radius: var(--r-sm); background: var(--c-ink); color: var(--c-surface); font-size: 12px; white-space: nowrap; pointer-events: none; z-index: 2; font-variant-numeric: tabular-nums; }
.spark.on .spark__tip { display: flex; }
.spark__tip span { opacity: .7; font-size: 11px; }
.spark svg { width: 100%; height: auto; display: block; overflow: visible; }
.spark--empty { min-height: 96px; place-content: center; text-align: center; font-size: 12.5px; color: var(--c-muted); border-radius: var(--r-md); background: var(--c-raised); }
.spark__guide { stroke: var(--c-line); stroke-dasharray: 2 3; }
.spark__tick { font-size: 9px; fill: var(--c-muted); font-weight: 600; }
.spark__line { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.spark__area { opacity: .1; }
.spark__proj { fill: none; stroke-width: 1.6; stroke-dasharray: 4 3; }
.spark__hollow { fill: var(--c-surface); stroke-width: 1.8; }
.spark__axis { display: flex; justify-content: space-between; padding-left: 20px; font-size: 10.5px; color: var(--c-muted); }
.gcard__goal { display: grid; gap: 6px; padding: 10px 12px; border-radius: var(--r-md); background: var(--c-raised); }
.gcard__bar { height: 6px; border-radius: 6px; background: color-mix(in oklab, var(--c-ink) 8%, transparent); overflow: hidden; }
.gcard__bar i { display: block; height: 100%; border-radius: inherit; background: var(--cc); transition: width .6s var(--ease, ease); }
.gcard__goaltext { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--c-ink2); }
.gcard__goaltext b { font-weight: 600; color: var(--c-ink); }
.gcard__editgoal { justify-self: start; font-size: 11.5px; }
.gcard__setgoal { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 2px 0; font: inherit; font-size: 12.5px; font-weight: 500; color: var(--c-accent); }
.gcard__goalform { display: flex; align-items: center; gap: 6px; }
.gcard__goalform .input { width: 80px; height: 28px; }
@media (max-width: 1100px) { .gtiles { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .gtiles { grid-template-columns: 1fr; } .gtile--wide { grid-template-columns: 1fr; } }

/* ---------- settings: sortable lists ---------- */
.sortlist { list-style: none; margin: 0; padding: 0 8px 8px; display: grid; gap: 2px; }
.sortlist__item { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 2px 4px 2px 8px; border-radius: var(--r-md); background: var(--c-surface); cursor: grab; }
.sortlist__item:hover { background: var(--c-raised); }
.sortlist__item.dragging { opacity: .4; }
.sortlist__item.off .sortlist__label { color: var(--c-muted); text-decoration: line-through; text-decoration-color: color-mix(in oklab, var(--c-muted) 50%, transparent); }
.sortlist__label { flex: 1; min-width: 0; font-size: 13.5px; color: var(--c-ink); }
.sortlist__nick { height: 28px; width: 100%; border-color: transparent; background: transparent; }
.sortlist__nick:hover, .sortlist__nick:focus { border-color: var(--c-line); background: var(--c-surface); }
.sortlist .hs__acts .iconbtn:disabled { opacity: .3; }

/* ---------- notes ---------- */
.notes { display: grid; grid-template-columns: 280px minmax(0, 1fr); min-height: 560px; overflow: hidden; }
.notes__list { border-right: 1px solid var(--c-line); display: flex; flex-direction: column; min-height: 0; background: color-mix(in oklab, var(--c-raised) 40%, var(--c-surface)); }
.notes__list .input { margin: 12px; width: auto; }
.notes__items { overflow-y: auto; flex: 1; padding: 0 8px 8px; display: grid; gap: 2px; align-content: start; }
.note-item { display: grid; gap: 2px; width: 100%; padding: 10px 12px; border: 0; border-radius: var(--r-md); background: none; text-align: left; color: inherit; }
.note-item:hover { background: var(--c-raised); }
.note-item[aria-current="true"] { background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line), var(--shadow-sm); }
.note-item strong { font-size: 13.5px; font-weight: 500; color: var(--c-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notes__editor { display: flex; flex-direction: column; gap: 8px; padding: 16px 32px 24px; }
.notes__title { font-size: 24px; line-height: 32px; font-weight: 700; letter-spacing: -.02em; border: 0; background: none; padding: 8px 0 0; color: var(--c-ink); width: 100%; }
.notes__title:focus, .notes__body:focus { outline: none; }
.notes__body { flex: 1; min-height: 380px; border: 0; background: none; resize: none; font-size: 15px; line-height: 1.65; padding: 0; color: var(--c-ink); max-width: 72ch; }
@media (max-width: 860px) { .notes { grid-template-columns: 1fr; } .notes__list { border-right: 0; border-bottom: 1px solid var(--c-line); max-height: 260px; } }

/* ---------- appearance + settings ---------- */
.themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 12px; }
.theme { border: 1px solid var(--c-line); background: var(--c-surface); border-radius: var(--r-lg); padding: 6px; display: grid; gap: 6px; text-align: left; transition: box-shadow .15s, border-color .15s; }
.theme:hover { border-color: color-mix(in oklab, var(--c-muted) 45%, var(--c-line)); }
.theme[aria-checked="true"] { border-color: var(--c-accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--c-accent) 22%, transparent); }
.theme__pv { height: 76px; border-radius: var(--r-md); overflow: hidden; display: grid; grid-template-columns: 28% 1fr; background: var(--pv-bg); box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); }
.theme__pv i { display: block; background: var(--pv-rail); }
.theme__pv div { padding: 10px 8px; display: grid; gap: 6px; align-content: start; }
.theme__pv b { display: block; height: 12px; border-radius: 3px; background: var(--pv-surface); box-shadow: 0 0 0 1px var(--pv-line); }
.theme__pv b:nth-child(2) { width: 55%; height: 8px; background: var(--pv-accent); box-shadow: none; }
.theme__pv b:nth-child(3) { width: 80%; height: 6px; background: var(--pv-line); box-shadow: none; }
.theme__name { font-size: 12.5px; font-weight: 500; padding: 0 4px 2px; display: flex; justify-content: space-between; }
.theme__name small { color: var(--c-muted); font-weight: 400; text-transform: capitalize; }
.field { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; border-top: 1px solid var(--c-line); }
.field:first-child { border-top: 0; }
.field__text { display: grid; gap: 2px; min-width: 0; }
.field__text strong { font-weight: 500; }
.field__text span { font-size: 12.5px; color: var(--c-muted); }
.switch { appearance: none; width: 32px; height: 20px; border-radius: 10px; background: color-mix(in oklab, var(--c-muted) 35%, var(--c-line)); position: relative; margin: 0; flex: none; cursor: pointer; transition: background .2s var(--ease); }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.25); transition: transform .2s var(--ease); }
.switch:checked { background: var(--c-accent); }
.switch:checked::after { transform: translateX(12px); }

input[type=color] { width: 32px; height: 24px; border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 0; background: none; cursor: pointer; }
input[type=range] { accent-color: var(--c-accent); }
.label { font-size: 12px; font-weight: 500; color: var(--c-muted); margin-bottom: 8px; display: block; }

/* ---------- palette ---------- */
.palette { position: fixed; inset: 0; z-index: 10; background: rgba(15, 18, 24, .28); display: grid; place-items: start center; padding-top: 14vh; pointer-events: auto; }
.palette__box { width: min(640px, calc(100vw - 32px)); background: var(--c-surface); border-radius: var(--r-lg); box-shadow: var(--shadow-lg); overflow: hidden; border: 1px solid var(--c-line); }
.palette__input { display: flex; align-items: center; gap: 12px; padding: 0 16px; border-bottom: 1px solid var(--c-line); color: var(--c-muted); }
.palette__input input { flex: 1; border: 0; background: none; height: 52px; font-size: 15px; color: var(--c-ink); outline: none; }
.palette__list { max-height: 52vh; overflow-y: auto; padding: 6px; list-style: none; margin: 0; }
.palette__item { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 10px; border-radius: var(--r-md); cursor: pointer; color: var(--c-ink); }
.palette__item .i { color: var(--c-muted); }
.palette__item[aria-selected="true"] { background: var(--c-raised); }
.palette__item[aria-selected="true"] .i { color: var(--c-accent); }
.palette__item .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.palette__item small { color: var(--c-muted); font-size: 12px; }
.palette__group { padding: 10px 10px 4px; font-size: 12px; font-weight: 500; color: var(--c-muted); }

/* ---------- links that look like UI ---------- */
.row__text, .gl, .announce, .mcal__day, .gpa-course, .rail__section, .course-link { color: inherit; text-decoration: none !important; }
.row__text { display: block; }
.row__text:focus-visible { outline: none; }
.row:has(.row__text:focus-visible)::before { opacity: 1; box-shadow: inset 0 0 0 2px var(--c-accent); }
.row__del { opacity: 0; }
.row:hover .row__del, .row__del:focus-visible { opacity: 1; }
.rail__section { display: block; }
.rail__section:hover { color: var(--c-railInk); }
.gpa-course { display: inline-flex; align-items: center; gap: 10px; font-weight: 500; }
.gpa-course:hover { color: var(--c-accent); }
.announce strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.announce .row__meta { margin-top: 0; }
.hero { align-items: center; }
.rows > li:not(.row) { list-style: none; }
.addrow { grid-template-columns: minmax(0, 1fr) 160px auto auto; }

/* ---------- settings popup ---------- */
.modal { position: fixed; inset: 0; z-index: 11; background: rgba(15, 18, 24, .32); display: grid; place-items: center; padding: 24px; pointer-events: auto; }
.modal__box { width: min(640px, 100%); max-height: min(720px, calc(100vh - 48px)); display: flex; flex-direction: column; background: var(--c-bg);
  border: 1px solid var(--c-line); border-radius: var(--r-lg); box-shadow: var(--shadow-lg); overflow: hidden; }
.modal__head { display: flex; align-items: center; justify-content: space-between; padding: 16px 16px 4px 24px; }
.modal__head h2 { font-size: 18px; line-height: 28px; font-weight: 600; letter-spacing: -.01em; }
.modal__box > .tabs { padding: 0 24px; }
.modal__body { padding: 20px 24px; overflow-y: auto; display: grid; gap: 16px; align-content: start; }
.modal__foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 24px; border-top: 1px solid var(--c-line); }
.modal .themes { grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
.modal .theme__pv { height: 44px; }
.modal .theme__pv div { padding: 6px; gap: 4px; }
.modal .theme__pv b { height: 8px; }
.modal .field { cursor: pointer; }

/* ---------- toast + launcher ---------- */
.toast { position: fixed; left: 50%; bottom: 24px; z-index: 12; transform: translateX(-50%); display: flex; gap: 12px; align-items: center; min-height: 40px; padding: 0 8px 0 14px;
  border-radius: var(--r-md); background: var(--c-ink); color: var(--c-surface); font-weight: 500; font-size: 13px; box-shadow: var(--shadow-lg); pointer-events: auto; visibility: hidden; opacity: 0; }
.toast .i { color: color-mix(in oklab, var(--c-accent) 55%, var(--c-surface)); }
.toast button { border: 0; background: none; color: color-mix(in oklab, var(--c-accent) 50%, var(--c-surface)); font-weight: 600; height: 28px; padding: 0 8px; border-radius: var(--r-sm); }
.toast button:hover { background: color-mix(in oklab, var(--c-surface) 12%, transparent); }
.canvasbar { position: fixed; z-index: 3; top: 12px; right: 16px; pointer-events: auto; display: flex; gap: 8px; }
.app.open .canvasbar { display: none; }
.canvasbar .btn { box-shadow: var(--shadow-lg); }
@media (max-width: 760px) { .app { --rail-w: 64px; } .app .nav__label, .app .rail__section, .app .user__text, .app .count, .app .brand__text { display: none; }
  .app .nav__item, .app .brand { justify-content: center; padding: 0; } .top { padding: 0 16px; } .page { padding: 20px 16px 48px; }  }
@media (prefers-reduced-motion: reduce) { .app * { transition-duration: .01ms !important; animation: none !important; } }
`;
