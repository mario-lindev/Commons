# Commons for Canvas

A free Chrome extension that gives Canvas a calmer, faster home: one to-do list for everything that's due, a what-if grade calculator, a GPA calculator, a focus timer, notes and themes that cover every Canvas page. No account, no paywall, no tracking.

## Download

| Browser | Download |
|---|---|
| **Chrome, Edge, Brave, Arc** | [⬇ Commons-for-Canvas.zip](https://github.com/mario-lindev/Commons/releases/latest/download/Commons-for-Canvas.zip) |
| **Firefox** | [⬇ Commons-for-Canvas-firefox.xpi](https://github.com/mario-lindev/Commons/releases/latest/download/Commons-for-Canvas-firefox.xpi) |

Both are rebuilt automatically every time the extension changes, so these links always give you the newest version.

## Install on Chrome, Edge, Brave or Arc

1. Unzip the download into a folder you'll keep. The browser runs the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder (the one with `manifest.json` in it).
4. Open your school's Canvas. Addresses ending in `instructure.com` work straight away; for any other address, click the Commons toolbar icon and connect it.

**Update:** download the zip again, replace the folder's contents with it, then press ↻ on the Commons card in `chrome://extensions` and refresh Canvas.

## Install on Firefox

Firefox only installs add-ons permanently once Mozilla has signed them. Which steps you follow depends on whether this repo's build is signed (the [latest release](https://github.com/mario-lindev/Commons/releases/latest) says which).

- **Signed build:** click the `.xpi` link above and choose **Add**. It updates itself whenever a new build is published.
- **Unsigned build, regular Firefox:** download the `.xpi`, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick the file. Firefox removes it when it restarts.
- **Unsigned build, Firefox Developer Edition or Nightly:** in `about:config` set `xpinstall.signatures.required` to `false`, then drag the `.xpi` onto a Firefox window to install it permanently.

### Turning on signed Firefox builds (repo owner)

1. Sign in at [addons.mozilla.org](https://addons.mozilla.org/developers/addon/api/key/) and generate API credentials.
2. Add them as repository secrets named `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (Settings → Secrets and variables → Actions).
3. Push any change, or run the **Build extension** workflow by hand. Each build is then signed as an unlisted add-on (it does not appear on the public add-ons site) and Firefox picks up new versions on its own.

## What's inside

- **Home:** what's due today, coming up and done, with check-off that syncs to Canvas, steps, time estimates and notes on any task.
- **Grades:** what-if scores for every assignment, the average you need to hit a goal, and a GPA calculator that puts classes with Honors, AP or IB in their name on a 5-4-3-1-0 scale and the rest on 4-3-2-1-0.
- **Focus:** a focus timer with breaks for a course or an assignment; it keeps running while you move around Canvas and rings when time is up, whichever tab you are in.
- **Make it yours:** hide the logo, rename the sidebar, reorder or hide sidebar links and courses, and drag any Home section (to-do, this week, calendar, grades, quick note, GPA trend, term goal, focus, notes) under your to-do or to the side, at half or full width.
- **This week:** a day-by-day strip that shows which days are heavy, with each day's work underneath to check off.
- **Quick note and GPA trend:** sections you can add to Home from Customize.
- **Grades overview:** weighted and unweighted GPA, an unweighted term GPA goal with the smallest grade bumps that get you there, a GPA trend that records each term as it ends and adds them into a cumulative GPA, a trend line for every class you can hover to see the percent on any date, goals with what you need on the work left, and an overall what-if GPA: change any class's percent right on its card. Percents round at .5, so 89.5 counts as 90.
- **Themes and fonts:** light and dark themes applied to Canvas's own pages, not just the sidebar, and 29 fonts including San Francisco, Roc Grotesk (when installed), Satoshi and Geist.
- **Shorter course names, a cleaner sidebar and ⌘K search** across tasks, courses and pages.

## Repo layout

- `commons/`: the extension itself (Manifest V3, plain JavaScript, no build step).
- `scripts/build-zip.sh`: packs `commons/` into `dist/Commons-for-Canvas.zip` (Chrome) and `dist/Commons-for-Canvas-firefox.xpi` (Firefox, manifest from `scripts/firefox-manifest.mjs`).
- `.github/workflows/release.yml`: runs the build on every push to `main`, signs the Firefox build when Mozilla keys are set, and replaces the **latest** release.
- `test-harness/`: a small local mock of Canvas for trying changes (`node test-harness/server.mjs`, then open `http://localhost:5178`).

Commons is an independent, clean-room project written against the public Canvas API. It is not affiliated with Instructure, BetterCanvas or BetterCampus.
