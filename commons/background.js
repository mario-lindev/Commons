/* Commons for Canvas — background (service worker in Chrome, event page in Firefox).
 * - registers content scripts on self-hosted Canvas domains the student enables
 * - desktop notifications for upcoming work (scheduled from data the Canvas tab sends)
 * - the focus timer's sound, so it rings whichever tab you are in
 * - daily theme rotation */
// Chrome runs this as a service worker; Firefox runs it as a background page with these files listed in its manifest.
if (typeof importScripts === "function") importScripts("lib/settings.js", "lib/themes.js");

const SCRIPT_FILES = chrome.runtime.getManifest().content_scripts[0].js;

let syncing = Promise.resolve();
function syncDomainScripts() {
  // Serialise: overlapping unregister/register calls would fail with a duplicate id.
  syncing = syncing.then(doSyncDomainScripts, doSyncDomainScripts);
  return syncing;
}

async function doSyncDomainScripts() {
  const { customDomains = [] } = await CommonsSettings.getAll();
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: ["commons-custom"] }).catch(() => []);
  if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: ["commons-custom"] });
  const granted = [];
  for (const d of customDomains) {
    const origin = `https://${d}/*`;
    if (await chrome.permissions.contains({ origins: [origin] })) granted.push(origin);
  }
  if (!granted.length) return;
  await chrome.scripting.registerContentScripts([{
    id: "commons-custom", matches: granted, js: SCRIPT_FILES, css: ["content/content.css"],
    runAt: "document_start", allFrames: true, matchOriginAsFallback: true, persistAcrossSessions: true,
  }]);
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await syncDomainScripts();
  await scheduleRotation();
  if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("options/options.html#connect") });
});
chrome.runtime.onStartup.addListener(() => { syncDomainScripts(); scheduleRotation(); });
chrome.permissions.onRemoved.addListener(syncDomainScripts);

// ---------- theme rotation ----------
async function scheduleRotation() {
  const s = await CommonsSettings.getAll();
  if (s.themeRotate) chrome.alarms.create("rotate-theme", { periodInMinutes: 24 * 60, delayInMinutes: 1 });
  else chrome.alarms.clear("rotate-theme");
}
async function rotateTheme() {
  const s = await CommonsSettings.getAll();
  const T = CommonsThemes.THEMES;
  const cur = T[s.theme] || T.commons;
  const names = Object.keys(T).filter((k) => T[k].mode === cur.mode);
  const next = names[(names.indexOf(s.theme) + 1) % names.length];
  await CommonsSettings.set({ theme: next });
}
chrome.storage.onChanged.addListener((c) => { if (c.themeRotate) scheduleRotation(); if (c.customDomains) syncDomainScripts(); });

// ---------- notifications ----------
async function notify(title, message, url) {
  const id = "commons-" + Date.now();
  if (url) await chrome.storage.session.set({ [id]: url });
  chrome.notifications.create(id, { type: "basic", iconUrl: "icons/icon128.png", title, message, priority: 1 });
}
chrome.notifications.onClicked.addListener(async (id) => {
  const got = await chrome.storage.session.get(id);
  if (got[id]) chrome.tabs.create({ url: got[id] });
  chrome.notifications.clear(id);
});

async function scheduleDue(items, origin) {
  const s = await CommonsSettings.getAll();
  if (!s.reminderNotifications) return;
  const { dueMeta = {} } = await chrome.storage.local.get("dueMeta");
  const now = Date.now();
  for (const it of items) {
    const at = new Date(it.due).getTime() - s.reminderHours * 3600e3;
    const name = "due|" + it.key;
    if (new Date(it.due).getTime() < now || dueMeta[it.key]?.fired) continue;
    dueMeta[it.key] = { title: it.title, due: it.due, url: origin + (it.url || "") };
    chrome.alarms.create(name, { when: Math.max(now + 5000, at) });
  }
  for (const [k, v] of Object.entries(dueMeta)) if (new Date(v.due).getTime() < now - 864e5) delete dueMeta[k];
  await chrome.storage.local.set({ dueMeta });
}

// ---------- focus timer sound ----------
// The Canvas tab says when the timer ends; an alarm rings it then, even if that tab is in the background.
let ringing = Promise.resolve();
function timerChanged(endAt) {
  if (endAt) chrome.alarms.create("timer-end", { when: endAt });
  else chrome.alarms.clear("timer-end");
}
// The alarm and the tab both report each end, up to half a minute apart (Chrome delays short alarms), so it rings once.
function timerEnded(endAt) {
  ringing = ringing.then(async () => {
    const { rung } = await chrome.storage.session.get("rung");
    if (!endAt || Math.abs(endAt - (rung || 0)) < 60e3) return;
    await chrome.storage.session.set({ rung: endAt });
    if (Date.now() - endAt > 5 * 60e3) return; // the computer was asleep or the browser closed
    if ((await CommonsSettings.getAll()).focusSound) await ring();
  }).catch(() => {});
  return ringing;
}
async function ring() {
  if (typeof CommonsChime !== "undefined") { await CommonsChime.play(); return; } // Firefox
  await chrome.offscreen.createDocument({ url: "offscreen/offscreen.html", reasons: ["AUDIO_PLAYBACK"], justification: "Ring when the focus timer ends" })
    .catch(() => {}); // already open
  const res = await chrome.runtime.sendMessage({ type: "offscreen-ring" });
  if (!res?.ok) throw new Error(res?.error || "No sound");
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "timer-end") return timerEnded(alarm.scheduledTime);
  if (alarm.name === "rotate-theme") return rotateTheme();
  if (alarm.name.startsWith("due|")) {
    const key = alarm.name.slice(4);
    const { dueMeta = {} } = await chrome.storage.local.get("dueMeta");
    const m = dueMeta[key];
    const s = await CommonsSettings.getAll();
    if (!m || m.fired || !s.reminderNotifications || s.todoDone?.[key]) return;
    const when = new Date(m.due).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });
    await notify("Due soon", `${m.title} — ${when}`, m.url);
    dueMeta[key].fired = true;
    await chrome.storage.local.set({ dueMeta });
  }
});

// ---------- messages ----------
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === "open-options") { chrome.runtime.openOptionsPage(); return; }
  if (msg?.type === "notify") { notify(msg.title, msg.message, msg.url); return; }
  if (msg?.type === "timer") { timerChanged(msg.endAt); return; }
  if (msg?.type === "timer-ended") { timerEnded(msg.endAt); return; }
  if (msg?.type === "timer-test") { ring().then(() => reply({ ok: true }), (e) => reply({ ok: false, error: e.message })); return true; }
  if (msg?.type === "schedule-due") { scheduleDue(msg.items || [], sender.origin || new URL(sender.url).origin); return; }
  if (msg?.type === "sync-domains") { syncDomainScripts().then(() => reply({ ok: true }), (e) => reply({ ok: false, error: e.message })); return true; }
});
