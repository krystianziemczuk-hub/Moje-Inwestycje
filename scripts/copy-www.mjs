import { cp, mkdir, rm } from "node:fs/promises";

const files = ["index.html", "styles.css", "app.js", "config.js", "manifest.webmanifest", "sw.js", "delete-account.html"];
await rm("www", { recursive: true, force: true });
await mkdir("www", { recursive: true });
for (const file of files) await cp(file, "www/" + file);
await cp("assets", "www/assets", { recursive: true });
console.log("Web application copied to www/.");
