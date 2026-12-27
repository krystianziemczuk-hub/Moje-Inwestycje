import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const deletionPage = fs.readFileSync("delete-account.html", "utf8");
const deletionFunction = fs.readFileSync("supabase/functions/delete-account/index.ts", "utf8");
const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
new vm.Script(app, { filename: "app.js" });

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicates.length) throw new Error("Duplicate HTML ids: " + duplicates.join(", "));

const used = [...new Set([...app.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]))];
const missing = used.filter((id) => !ids.includes(id));
if (missing.length) throw new Error("Missing HTML ids: " + missing.join(", "));

const icon = manifest.icons?.[0]?.src;
if (!icon || !fs.existsSync(icon.replace(/^\.\//, ""))) throw new Error("PWA icon is missing.");
if (!html.includes('id="deleteAccount"')) throw new Error("In-app account deletion control is missing.");
if (!deletionPage.includes('id="deleteButton"') || !deletionPage.includes("delete-account")) throw new Error("External account deletion page is incomplete.");
if (!deletionFunction.includes("admin.auth.getUser(token)") || !deletionFunction.includes("admin.auth.admin.deleteUser(user.id)")) throw new Error("Account deletion function must verify the caller and delete only that caller.");
for (const file of ["styles.css", "config.js", "sw.js", "assets/icon.svg", "delete-account.html", "supabase/functions/delete-account/index.ts"]) {
  if (!fs.existsSync(file)) throw new Error("Required app file is missing: " + file);
}
const config = fs.readFileSync("config.js", "utf8");
if (/service_role|sb_secret_/i.test(config)) throw new Error("A server secret must never be shipped in config.js.");
if (!config.includes("sb_publishable_")) throw new Error("Supabase publishable key is not configured.");
if (!/TESTER_MODE:\s*false/.test(config)) throw new Error("Global tester PRO mode must be disabled.");
if (!app.includes('client.rpc("activate_pro_trial"')) throw new Error("14-day PRO trial activation is missing.");
if (!html.includes('data-pro-trial="monthly"') || !html.includes('data-pro-trial="yearly"') || !html.includes('id="proTrialStatus"')) throw new Error("PRO trial purchase UI is incomplete.");

console.log("PASS: JavaScript syntax, HTML ids, PWA manifest/assets and public-key safety.");
