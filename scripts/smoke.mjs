// Smoke test: starts the built app against a throw-away data folder and exercises the main API flows.
// Usage: npm run build && npm run smoke   (never touches ./data)
import { spawn } from "node:child_process";
import http from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = process.env.SMOKE_PORT ?? "3099";
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = mkdtempSync(join(tmpdir(), "prompt-library-smoke-"));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
  env: { ...process.env, PROMPT_LIBRARY_DATA_DIR: dataDir }, stdio: ["ignore", "inherit", "inherit"],
});
let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + detail}`); if (!ok) failures++; };
const json = (path, init = {}) => fetch(BASE + path, { ...init, headers: { "Content-Type": "application/json", Origin: BASE, ...(init.headers ?? {}) } });

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/api/prompts")).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }
  const first = await (await fetch(BASE + "/api/prompts")).json();
  check("library starts with the example prompts", first.prompts.length > 0 && first.prompts.every((p) => p.title));
  const created = await json("/api/prompts", { method: "POST", body: JSON.stringify({ title: "Smoke: summarise meeting notes", promptText: "Summarise {{notes}} for {{audience}}.", category: "Testing", tags: ["smoke"] }) });
  check("create a prompt (201)", created.status === 201, String(created.status));
  const found = await (await fetch(BASE + "/api/prompts?q=meeting%20notes")).json();
  check("full-text search finds it", found.prompts.some((p) => p.title.startsWith("Smoke:")));
  const typo = await (await fetch(BASE + "/api/prompts?q=reserch")).json();
  check("search tolerates a small typo in a title word", typo.prompts.some((p) => /research/i.test(p.title)));
  const stemTypo = await (await fetch(BASE + "/api/prompts?q=sumarise")).json();
  check("typo tolerance also works for stemmed words", stemTypo.prompts.some((p) => p.title.startsWith("Smoke:")));
  const invalid = await json("/api/prompts", { method: "POST", body: JSON.stringify({ title: "" }) });
  check("validation rejects an empty prompt (400)", invalid.status === 400, String(invalid.status));
  const crossSite = await fetch(BASE + "/api/prompts", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
  check("cross-site write is blocked (403)", crossSite.status === 403, String(crossSite.status));
  const badHost = await new Promise((resolve) => http.get({ host: "127.0.0.1", port: PORT, path: "/api/prompts", headers: { Host: "attacker.example" } }, (r) => { r.resume(); resolve(r.statusCode); }).on("error", () => resolve(0)));
  check("unexpected Host header is blocked (403)", badHost === 403, String(badHost));
  const exp = await fetch(BASE + "/api/export?format=json");
  const body = await exp.text();
  check("JSON export contains the new prompt", exp.ok && body.includes("Smoke: summarise meeting notes"), String(exp.status));
} catch (e) {
  check("smoke run", false, String(e));
} finally {
  server.kill();
  rmSync(dataDir, { recursive: true, force: true });
}
console.log(failures ? `${failures} check(s) failed` : "all smoke checks passed");
process.exit(failures ? 1 : 0);
