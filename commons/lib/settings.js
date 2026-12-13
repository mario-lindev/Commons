/* Commons for Canvas — settings schema and storage.
 * Loaded by content scripts, the popup, the options page and the service worker.
 * Everything is free: there is no tier, license check or feature gate anywhere. */
(function (root) {
  const DEFAULTS = {
    // ---- Appearance -------------------------------------------------------
    // Commons shell: full-screen app with a navigation rail that replaces Canvas's own.
    takeover: true,              // show the Commons rail on every Canvas page
    openOnHome: true,            // open the Commons app automatically on the Canvas home page
    railCollapsed: false,
    homeView: "overview",

    // ---- Layout (all movable / hideable) -----------------------------------
    showBrand: true,             // the Commons mark at the top of the sidebar
    brandName: "Commons",        // its title
    railOrder: ["overview", "courses", "calendar", "inbox", "grades", "focus", "notes"],
    railHidden: [],              // sidebar links the student turned off
    showCourses: true,           // course list in the sidebar
    courseOrder: [],             // courseIds in the order the student dragged them
    railCounts: true,            // little number badges in the sidebar
    homeLayout: { main: ["todo"], side: ["progress", "calendar", "grades", "announcements"] }, // anything not listed is hidden
    showGreeting: true,
    density: "comfortable",      // comfortable | compact
    todoStyle: "list",           // list | cards
    
    theme: "commons",            // preset id or "custom"
    themeSchedule: "fixed",      // fixed | system | time
    themeLight: "commons",       // used by system/time schedules
    themeDark: "midnight",
    themeFrom: "20:00",          // dark from
    themeTo: "07:00",            // light from
    themeRotate: false,          // rotate through presets of the same mode daily
    customTheme: {},             // full token set when theme === "custom"
    skinCanvas: true,            // paint Canvas's own pages with the theme
    accentColor: "",            // overrides Canvas brand colour when set
    customFont: "",              // Google Font family name, "" = Canvas default
    fontScale: 100,              // percent
    roundness: 8,                // px radius for cards/buttons
    fullWidth: false,
    hideSidebarLogo: false,
    hideGlobalNavBadges: false,
    customCss: "",

    // ---- Dashboard cards --------------------------------------------------
    cardGrades: true,
    cardGradeFormat: "percent", // percent | letter | both
    cardGradeHover: false,       // only reveal grades on hover
    cardAssignments: true,
    cardAssignmentCount: 3,
    cardAssignmentHideDone: true,
    cardStyle: "default",        // default | condensed | minimal
    cardColumns: 0,              // 0 = Canvas default, else 2..6
    cardHideImages: false,
    cardGradient: false,
    cardColorPalette: "",        // name of palette to apply to all cards, "" = untouched
    cardImages: {},              // { courseId: url }
    cardNicknames: {},           // { courseId: "nickname" }
    cardLinks: [],               // [{ title, url, color }] extra custom cards
    hiddenCourses: [],           // courseIds hidden from dashboard

    // ---- To-do / sidebar --------------------------------------------------
    betterTodo: true,
    todoCount: 8,
    todoHideDone: true,
    todoShowOverdue: true,
    todoHoverPreview: true,
    todoColors: true,
    todoDone: {},                // { plannableKey: timestamp } locally completed
    customTasks: [],             // [{ id, title, due, courseId, done, subtasks: [{ id, title, done }] }]
    taskMeta: {},                // { plannableKey: { minutes, notes, subtasks } } personal details on Canvas items
    notesList: [],               // [{ id, title, body, courseId, updated }]
    relativeDates: true,

    // ---- Dashboard extras --------------------------------------------------
    dashboardNotes: true,
    notes: "",
    focusTimer: true,
    focusMinutes: 25,
    focusSound: true,            // ring when a focus round or break ends
    weekCalendar: true,
    commonsDashboard: false,     // full Study Commons replacement dashboard

    // ---- Grades -----------------------------------------------------------
    gpaCalculator: true,
    gpaScale: [                  // 4-point values; Honors/AP/IB classes add 1 to A, B and C (see levelOf in features/grades.js)
      { min: 93, letter: "A", points: 4.0 },
      { min: 90, letter: "A-", points: 4.0 },
      { min: 87, letter: "B+", points: 3.0 },
      { min: 83, letter: "B", points: 3.0 },
      { min: 80, letter: "B-", points: 3.0 },
      { min: 77, letter: "C+", points: 2.0 },
      { min: 73, letter: "C", points: 2.0 },
      { min: 70, letter: "C-", points: 2.0 },
      { min: 67, letter: "D+", points: 1.0 },
      { min: 63, letter: "D", points: 1.0 },
      { min: 60, letter: "D-", points: 1.0 },
      { min: 0, letter: "F", points: 0.0 },
    ],
    gpaCredits: {},              // { courseId: credits }
    gpaWeights: {},              // old setting: only "none" is still read (now 0 credits); the level comes from the course name
    gpaPrior: { gpa: 0, credits: 0 },
    gradeGoals: {},              // { courseId: percent } goal per class
    gpaGoal: 0,                  // unweighted term GPA goal (up to 4), 0 = not set
    gpaView: "uw",               // which GPA the trend shows: "uw" | "w"
    gpaTerms: [],                // [{ id, name, gpa, weighted, credits, auto, final }] one row per term, recorded as terms go by
    quickNote: "",
    whatIfGrades: true,
    showHiddenGradeTotals: true,

    // ---- Reminders --------------------------------------------------------
    reminders: true,
    reminderHours: 24,
    reminderNotifications: false,

    // ---- Misc quality-of-life ---------------------------------------------
    tabIcons: true,
    smoothScroll: false,
    hideRecentFeedback: false,
    hideComingUp: false,
    autoExpandModules: false,
    linkNewTab: false,
    customDomains: [],           // extra Canvas hosts the user enabled
    canvasUrl: "",               // the student's school Canvas, e.g. https://myschool.instructure.com/
  };

  // Keys that are large or per-device live in local storage; the rest sync.
  const LOCAL_KEYS = new Set(["quickNote", "cardImages", "notes", "customCss", "todoDone", "customTasks", "taskMeta", "notesList", "customTheme"]);

  const api = typeof chrome !== "undefined" ? chrome : null;

  function split(obj) {
    const sync = {}, local = {};
    for (const [k, v] of Object.entries(obj)) (LOCAL_KEYS.has(k) ? local : sync)[k] = v;
    return { sync, local };
  }

  async function getAll() {
    if (!api?.storage) return structuredClone(DEFAULTS);
    const [s, l] = await Promise.all([
      api.storage.sync.get(null).catch(() => ({})),
      api.storage.local.get(null).catch(() => ({})),
    ]);
    const out = structuredClone(DEFAULTS);
    for (const [k, v] of Object.entries({ ...s, ...l })) {
      if (!(k in DEFAULTS)) continue;
      out[k] = v && typeof v === "object" && !Array.isArray(v) && DEFAULTS[k] && typeof DEFAULTS[k] === "object" && !Array.isArray(DEFAULTS[k])
        ? { ...DEFAULTS[k], ...v }
        : v;
    }
    return out;
  }

  async function set(patch) {
    if (!api?.storage) return;
    const { sync, local } = split(patch);
    const jobs = [];
    // If sync is over quota, fall back to local; on success drop any stale local copy so it can't shadow sync.
    if (Object.keys(sync).length) jobs.push(api.storage.sync.set(sync).then(() => api.storage.local.remove(Object.keys(sync)), () => api.storage.local.set(sync)));
    if (Object.keys(local).length) jobs.push(api.storage.local.set(local));
    await Promise.all(jobs);
  }

  async function reset() {
    if (!api?.storage) return;
    await Promise.all([api.storage.sync.clear(), api.storage.local.clear()]);
  }

  function onChange(fn) {
    api?.storage?.onChanged.addListener((changes) => {
      const patch = {};
      for (const [k, { newValue }] of Object.entries(changes)) if (k in DEFAULTS) patch[k] = newValue ?? DEFAULTS[k];
      if (Object.keys(patch).length) fn(patch);
    });
  }

  const CARD_PALETTES = {
    commons: ["#e9d6cb", "#dcd7ef", "#d6e6d2", "#efe3c4", "#cfe3ea", "#f0d3dc", "#e3e0d1"],
    pastel: ["#ffadad", "#ffd6a5", "#fdffb6", "#caffbf", "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff"],
    forest: ["#173f34", "#285843", "#3d7a5c", "#5d9b76", "#7fb894", "#a8d3b5"],
    ocean: ["#03045e", "#023e8a", "#0077b6", "#0096c7", "#00b4d8", "#48cae4"],
    sunset: ["#ff6b6b", "#f06595", "#cc5de8", "#845ef7", "#5c7cfa", "#ff922b"],
    mono: ["#2b2b2b", "#404040", "#565656", "#6c6c6c", "#838383", "#9a9a9a"],
    neon: ["#ff006e", "#fb5607", "#ffbe0b", "#3a86ff", "#8338ec", "#06d6a0"],
    earth: ["#6b4226", "#8d5b3c", "#a47551", "#c19a6b", "#d9b99b", "#7a7f4f"],
  };

  root.CommonsSettings = { DEFAULTS, CARD_PALETTES, getAll, set, reset, onChange };
})(typeof self !== "undefined" ? self : globalThis);
