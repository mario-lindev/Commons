// Writes a Firefox manifest from the Chrome one: the same extension, with the few fields Firefox handles differently.
// Usage: node scripts/firefox-manifest.mjs <commons/manifest.json> <out/manifest.json>
// Env: FIREFOX_BUILD (number appended to the version so every build is newer), FIREFOX_UPDATE_URL (self-hosted updates).
import fs from "node:fs";

const [src, out] = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(src, "utf8"));
const build = process.env.FIREFOX_BUILD || "0";

m.version = `${m.version}.${build}`;
m.background = { scripts: ["lib/settings.js", "lib/themes.js", "lib/chime.js", "background.js"] };
m.permissions = m.permissions.filter((p) => p !== "offscreen"); // Chrome only; Firefox plays sound from its background page
m.options_ui = { page: m.options_page, open_in_tab: true };
delete m.options_page;
for (const cs of m.content_scripts) delete cs.match_origin_as_fallback;
m.browser_specific_settings = {
  gecko: {
    id: "commons-for-canvas@mario-lindev.github.io",
    strict_min_version: "128.0",
    data_collection_permissions: { required: ["none"] },
    ...(process.env.FIREFOX_UPDATE_URL ? { update_url: process.env.FIREFOX_UPDATE_URL } : {}),
  },
};

fs.writeFileSync(out, JSON.stringify(m, null, 2) + "\n");
console.log(`Firefox manifest v${m.version}`);
