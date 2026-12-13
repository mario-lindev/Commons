/* Declarative settings schema shared by the popup and the options page. */
(function (root) {
  const themeOptions = (mode) => () => Object.entries(CommonsThemes.THEMES).filter(([, t]) => !mode || t.mode === mode).map(([k, t]) => [k, t.name]);
  const paletteOptions = () => [["", "Keep Canvas colours"], ...Object.keys(CommonsSettings.CARD_PALETTES).map((k) => [k, k[0].toUpperCase() + k.slice(1)])];

  const SECTIONS = [
    {
      id: "connect", title: "Connect Canvas", icon: "globe",
      intro: "Tell Commons where your school's Canvas lives. Chrome will ask you to allow access to that address.",
      groups: [{ title: "Your Canvas", controls: [{ key: "canvasUrl", type: "connect" }] }],
    },
    {
      id: "appearance", title: "Appearance", icon: "palette",
      intro: "Dark mode, colours and type across all of Canvas.",
      groups: [
        { title: "Commons app", controls: [
          { key: "takeover", type: "toggle", label: "Commons sidebar on every Canvas page", quick: true },
          { key: "openOnHome", type: "toggle", label: "Open Commons on the Canvas home page" },
          { key: "railCollapsed", type: "toggle", label: "Collapse the sidebar to icons" },
        ] },
        { title: "Theme", controls: [
          { key: "theme", type: "themes", label: "Theme", quick: true },
          { key: "themeSchedule", type: "select", label: "Switch automatically", options: [["fixed", "No, always use my theme"], ["system", "Follow my device"], ["time", "Dark on a schedule"]] },
          { key: "themeLight", type: "select", label: "Light theme", options: themeOptions("light"), showIf: (s) => s.themeSchedule !== "fixed" },
          { key: "themeDark", type: "select", label: "Dark theme", options: themeOptions("dark"), showIf: (s) => s.themeSchedule !== "fixed" },
          { key: "themeFrom", type: "time", label: "Dark from", showIf: (s) => s.themeSchedule === "time" },
          { key: "themeTo", type: "time", label: "Light from", showIf: (s) => s.themeSchedule === "time" },
          { key: "themeRotate", type: "toggle", label: "Rotate themes daily", hint: "Moves to the next theme of the same kind once a day." },
          { key: "customTheme", type: "custom-theme", label: "Custom theme colours" },
        ] },
        { title: "Style", controls: [
          { key: "accentColor", type: "color-opt", label: "Accent colour", hint: "Buttons and links. Leave off to keep your school's colour." },
          { key: "customFont", type: "font", label: "Font" },
          { key: "fontScale", type: "range", label: "Text size", min: 85, max: 125, step: 5, unit: "%" },
          { key: "roundness", type: "range", label: "Corner roundness", min: 0, max: 24, step: 1, unit: "px" },
          { key: "fullWidth", type: "toggle", label: "Use the full window width" },
          { key: "hideSidebarLogo", type: "toggle", label: "Hide the school logo in navigation" },
          { key: "hideGlobalNavBadges", type: "toggle", label: "Hide unread badges in navigation" },
        ] },
      ],
    },
    {
      id: "dashboard", title: "Dashboard", icon: "grid",
      intro: "Course cards and the widgets beside them.",
      groups: [
        { title: "Course cards", controls: [
          { key: "cardGrades", type: "toggle", label: "Show grades on cards" },
          { key: "cardGradeFormat", type: "select", label: "Grade format", options: [["percent", "Percentage"], ["letter", "Letter"], ["both", "Letter and percentage"]], showIf: (s) => s.cardGrades },
          { key: "cardGradeHover", type: "toggle", label: "Only show grades on hover", showIf: (s) => s.cardGrades },
          { key: "cardAssignments", type: "toggle", label: "Show upcoming work on cards" },
          { key: "cardAssignmentCount", type: "range", label: "Items per card", min: 1, max: 10, step: 1, showIf: (s) => s.cardAssignments },
          { key: "cardAssignmentHideDone", type: "toggle", label: "Hide submitted work", showIf: (s) => s.cardAssignments },
          { key: "cardStyle", type: "select", label: "Card style", options: [["default", "Standard"], ["condensed", "Condensed"], ["minimal", "Minimal strip"]] },
          { key: "cardColumns", type: "select", label: "Columns", options: [[0, "Canvas default"], [2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]] },
          { key: "cardColorPalette", type: "select", label: "Colour palette", options: paletteOptions },
          { key: "cardGradient", type: "toggle", label: "Gradient cards" },
          { key: "cardHideImages", type: "toggle", label: "Hide course images" },
          { key: "cardLinks", type: "links", label: "Extra link cards", hint: "Add cards for sites you use alongside Canvas." },
          { key: "hiddenCourses", type: "info", label: "Nicknames, colours, images and hiding", hint: "Hover any course card on your dashboard and click the pencil." },
        ] },
        { title: "Widgets", controls: [
          { key: "betterTodo", type: "toggle", label: "Better to-do list", hint: "Course colours, check-off that syncs to Canvas, missing work and your own tasks." },
          { key: "todoCount", type: "range", label: "Items shown", min: 3, max: 20, step: 1, showIf: (s) => s.betterTodo },
          { key: "todoHideDone", type: "toggle", label: "Hide completed", showIf: (s) => s.betterTodo },
          { key: "todoShowOverdue", type: "toggle", label: "Include missing work", showIf: (s) => s.betterTodo },
          { key: "todoHoverPreview", type: "toggle", label: "Preview details on hover", showIf: (s) => s.betterTodo },
          { key: "todoColors", type: "toggle", label: "Use course colours", showIf: (s) => s.betterTodo },
          { key: "relativeDates", type: "toggle", label: "Relative due dates (“Tomorrow 11:59 PM”)" },
          { key: "weekCalendar", type: "toggle", label: "This-week strip" },
          { key: "dashboardNotes", type: "toggle", label: "Notes" },
          { key: "focusTimer", type: "toggle", label: "Focus timer" },
          { key: "focusSound", type: "toggle", label: "Focus timer sound", hint: "Rings when a focus round or break ends, whichever tab you are in." },
          { key: "hideComingUp", type: "toggle", label: "Hide Canvas “Coming up”" },
          { key: "hideRecentFeedback", type: "toggle", label: "Hide Canvas “Recent feedback”" },
        ] },
      ],
    },
    {
      id: "grades", title: "Grades", icon: "cap",
      intro: "GPA, what-if scores and grade goals.",
      groups: [
        { title: "Tools", controls: [
          { key: "gpaCalculator", type: "toggle", label: "GPA calculator", hint: "On the dashboard and the Grades page, with credits and cumulative GPA. Honors, AP and IB classes are spotted by name and use the 5.0 scale." },
          { key: "whatIfGrades", type: "toggle", label: "What-if scores and grade goals", hint: "On each course's Grades page. Try scores and see what you need on what's left." },
        ] },
        { title: "Previous terms", controls: [
          { key: "gpaPrior", type: "prior", label: "Cumulative GPA before this term" },
        ] },
        { title: "Letter scale", controls: [
          { key: "gpaScale", type: "scale", label: "Grade cut-offs and points" },
        ] },
      ],
    },
    {
      id: "reminders", title: "Reminders", icon: "bell",
      intro: "Never get surprised by a due date.",
      groups: [
        { title: "Reminders", controls: [
          { key: "reminders", type: "toggle", label: "Show a reminder in Canvas" },
          { key: "reminderHours", type: "select", label: "Remind me", options: [[3, "3 hours before"], [6, "6 hours before"], [12, "12 hours before"], [24, "1 day before"], [48, "2 days before"], [72, "3 days before"]] },
          { key: "reminderNotifications", type: "toggle", label: "Desktop notifications", hint: "Scheduled each time you open Canvas." },
        ] },
      ],
    },
    {
      id: "extras", title: "Extras", icon: "spark",
      intro: "Small things that add up.",
      groups: [
        { title: "Browsing", controls: [
          { key: "tabIcons", type: "toggle", label: "Course-coloured tab icons" },
          { key: "autoExpandModules", type: "toggle", label: "Expand all modules" },
          { key: "linkNewTab", type: "toggle", label: "Open outside links in a new tab" },
          { key: "smoothScroll", type: "toggle", label: "Smooth scrolling" },
        ] },
        { title: "Custom CSS", controls: [
          { key: "customCss", type: "textarea", label: "Your own CSS, applied on every Canvas page" },
        ] },
      ],
    },
    {
      id: "themes", title: "Themes & backup", icon: "layers",
      intro: "Save your look, share it as a file, restore it anytime.",
      groups: [{ title: "Themes", controls: [{ key: "_themes", type: "themes" }] }],
    },
  ];

  root.CommonsSchema = { SECTIONS };
})(typeof self !== "undefined" ? self : globalThis);
