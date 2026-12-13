# Commons for Canvas

A Chrome extension that makes Canvas calmer and smarter. It has no account, no paywall and no tracking. Every feature is free, including the ones BetterCampus sells as Pro.

This is an **independent, clean-room build**. It is written from scratch against the public Canvas REST API and a list of features. It contains no BetterCanvas or BetterCampus code, styles, preset names or servers.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose this `commons/` folder.
3. A **Connect Canvas** page opens. Paste your school's Canvas address, for example `myschool.instructure.com` or `canvas.myschool.edu`, and click **Connect**.
   - **`*.instructure.com`** addresses are allowed when you install, so they connect without a prompt.
   - **Any other address** brings up Chrome's prompt asking you to allow access to just that site. Commons only runs where you've allowed it.
4. Your Canvas opens with Commons running.

**After updating the files, reload the extension** (the ↻ on its card in `chrome://extensions`), then reload your Canvas tab. Chrome keeps running the old copy until you do.

## How it looks on Canvas

- **The Commons rail replaces Canvas's left navigation on every page.** It holds Overview, My tasks, Calendar, Courses, Grades, Notes, your course list, Inbox, Appearance and Settings.
- **The Canvas home page opens the Commons app.** This is a full-screen workspace drawn over Canvas, with a greeting, course shelf, next steps, day-at-a-glance, calendar, focus timer, announcements and your latest note.
- **"Classic dashboard" / "Canvas page"** hides the app and shows the real Canvas page, themed to match. Everything in Canvas still works.
- **⌘K / Ctrl K** searches tasks, courses, Canvas pages and actions from anywhere.
- Click any task for a side panel with the sanitised assignment description, time estimate, your own steps and notes, and mark-done that syncs to Canvas.

You can also click the Commons toolbar icon while you're on Canvas. If that tab is Canvas but Commons isn't allowed there yet, the popup offers **Turn on here**. Manage your addresses under Settings → Connect Canvas.

## Features

| Area | What you get | BetterCampus |
| --- | --- | --- |
| Commons app | Full-screen workspace over Canvas: overview, tasks (grouped, filters, search, your own tasks), month calendar, course pages with what-if, GPA, notes, ⌘K palette. | Partly **Pro** |
| Themes | 13 themes (6 light, 7 dark) that restyle both the app and Canvas's own pages live. Fixed, follow device, or dark on a schedule. Full custom theme editor. | Some **Pro** |
| Theme rotation | Moves to the next theme of the same kind once a day. | **Pro** |
| Style | Accent colour, any Google Font, text size, corner roundness, full width, hide logo or badges, custom CSS. | Free |
| Course cards | Grade badge (%, letter or both, optional hover-only), upcoming work per card, standard/condensed/minimal styles, 2–6 columns, 8 palettes, gradient, hide images, extra link cards. | Free |
| Card editor | Pencil on each card: nickname and colour are saved to Canvas; also a background image and hide-from-dashboard. | Image editor **Pro** |
| To-do | Course colours. Checking an item off syncs to the Canvas planner. Shows missing work, your own tasks, hover preview and relative dates. | Free |
| Widgets | This-week strip, notes, focus timer (25/45/60 min). | Custom lengths **Pro** |
| GPA | On the dashboard and the Grades page. Credits per course, 5.0 scale for classes with Honors, AP or IB in the name, cumulative GPA with prior terms, editable letter scale. | Free |
| What-if grades | Type any score on a course's Grades page. Handles group weights, drop lowest/highest, excused and omitted work, and shows the change from your real grade. | **Pro** |
| Grade goals | "You need X% on the N remaining assignments to reach Y%." | **Pro** |
| Reminders | Due-soon banner in Canvas, plus optional desktop notifications. | Free |
| Calendar export | Downloads an `.ics` file of due dates for Google, Outlook or Apple Calendar. | Sync **Pro** |
| Themes & backup | Save looks, export/import theme files, full settings backup, reset. | Free (limited) |
| Extras | Course-coloured tab icons, expand all modules, outside links in new tab, smooth scroll. | Free |

Not included: these need a hosted backend or an AI service.
- AI study tools: lecture transcription, flashcards and quizzes from notes, study chat.
- The pet/XP game.
- A shared community theme gallery.
- Support for non-Canvas LMSs.

## Privacy

- **Canvas data:** all requests go from your Canvas tab to your own Canvas host, using the session you are already signed in with. No tokens are stored, and nothing is sent anywhere else.
- **Fonts:** the only third-party request is Google Fonts, and only when you pick a custom font.
- **Storage:** settings sync through `chrome.storage.sync`. Notes, card images, custom tasks and custom CSS stay on the device in `chrome.storage.local`.

## Layout

```
manifest.json          MV3 manifest
background.js          service worker: custom domains, notifications, theme rotation
lib/settings.js        settings schema, presets, palettes, storage
lib/canvas-api.js      same-origin Canvas REST client (pagination, CSRF, caching)
content/core.js        Canvas detection, feature registry, live settings updates
content/features/      theme + style, classic-page cards, sidebar, grades, misc
content/shell/         the Commons app: store (data), ui (icons, sanitiser), styles,
                       views (overview, tasks, calendar, courses, grades, notes,
                       appearance, settings), shell (rail, routing, palette)
lib/themes.js          the 13 themes, token resolution, Canvas page skin
content/content.css    styles for injected UI (light + dark)
lib/connect.js         address normalising, Chrome access requests, Canvas detection
popup/                 toolbar popup (quick toggles, Canvas detection, export)
options/               full settings page (schema-driven)
```

## Testing without Canvas

`../test-harness/` serves mock Canvas pages that use Canvas's real class names, with a fake `chrome.*` API and fake `/api/v1` responses:

```bash
node test-harness/server.mjs
```

Then open:

| URL | Page |
| --- | --- |
| `http://localhost:5178/` | Commons app (Classic dashboard underneath) |
| `/grades` | GPA |
| `/courses/102/grades` | What-if and goals |
| `/opt` | Settings page |
| `/pop` | Popup |
