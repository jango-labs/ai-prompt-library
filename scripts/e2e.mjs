// End-to-end API test. Usage: node scripts/e2e.mjs http://127.0.0.1:3010 [phase]
// Run ONLY against a throwaway instance (PROMPT_LIBRARY_DATA_DIR pointing at a scratch folder).
const BASE = process.argv[2] ?? "http://127.0.0.1:3010";
const phase = process.argv[3] ?? "main";
const ORIGIN = new URL(BASE).origin;
let pass = 0, fail = 0;
const ok = (c, name, extra = "") => { (c ? pass++ : fail++); console.log(`${c ? "PASS" : "FAIL"}  ${name}${c ? "" : "  " + extra}`); };
const call = async (path, { method = "GET", json, raw, headers = {} } = {}) => {
  const res = await fetch(BASE + path, { method, headers: { Origin: ORIGIN, ...(json ? { "Content-Type": "application/json" } : {}), ...headers }, body: json ? JSON.stringify(json) : raw });
  const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, text, res };
};
const list = async (qs = "") => (await call("/api/prompts" + qs)).data;

if (phase === "main") {
  // startup, DB creation, seed
  let r = await list();
  ok(Array.isArray(r.prompts) && r.facets, "startup + database created + API responds");
  const seedCount = r.facets.total;
  ok(seedCount > 0, `seed data present (${seedCount} examples)`);
  ok(r.prompts.every((p) => p.isSeed), "seed prompts flagged as examples");

  // create
  r = await call("/api/prompts", { method: "POST", json: { title: "E2E Haiku Helper", promptText: "Write a haiku about {topic}.", description: "poetry helper", category: "E2E Cat", tags: ["poem", "zebraonly"], recommendedModel: "Claude" } });
  ok(r.status === 201 && r.data.id, "create prompt");
  const id = r.data.id;
  ok((await call("/api/prompts", { method: "POST", json: { title: "", promptText: "x" } })).status === 400, "create rejects empty title");

  // edit
  r = await call(`/api/prompts/${id}`, { method: "PUT", json: { ...r.data, title: "E2E Haiku Helper v2", tags: ["poem", "edited-tag"], description: "quokka description" } });
  ok(r.status === 200 && r.data.title.endsWith("v2") && r.data.tags.includes("edited-tag") && !r.data.tags.includes("zebraonly"), "edit prompt (title + tags)");
  ok((await list("?q=quokka")).prompts.some((p) => p.id === id), "search index updated after edit");
  ok(!(await list("?q=zebraonly")).prompts.some((p) => p.id === id), "removed tag no longer searchable");

  // duplicate
  r = await call(`/api/prompts/${id}/duplicate`, { method: "POST" });
  const dupId = r.data.id;
  ok(r.status < 300 && dupId !== id && r.data.title.includes("(copy)") && r.data.promptText === "Write a haiku about {topic}.", "duplicate prompt");

  // favorites
  await call(`/api/prompts/${id}/favorite`, { method: "POST", json: { favorite: true } });
  r = await list("?view=favorites");
  ok(r.prompts.some((p) => p.id === id), "favorite shows in Favorites view");
  await call(`/api/prompts/${id}/favorite`, { method: "POST", json: { favorite: false } });
  ok(!(await list("?view=favorites")).prompts.some((p) => p.id === id), "unfavorite");
  await call(`/api/prompts/${id}/favorite`, { method: "POST", json: { favorite: true } });

  // usage / recent (Copy Prompt records a use)
  ok((await list("?view=recent")).prompts.length === 0, "recent empty before any use");
  await call(`/api/prompts/${id}/use`, { method: "POST" });
  r = await list("?view=recent");
  ok(r.prompts[0]?.id === id && r.prompts[0].usageCount === 1 && r.prompts[0].lastUsedAt, "usage tracking + recent view");

  // search + filters
  ok((await list("?q=haiku")).prompts[0]?.id === id, "keyword search ranks title match first");
  ok((await list("?q=haikuu")).prompts.some((p) => p.id === id), "typo-tolerant search");
  ok((await list("?q=hai")).prompts.some((p) => p.id === id), "prefix search while typing");
  ok((await list("?category=E2E%20Cat")).prompts.every((p) => p.category === "E2E Cat") && (await list("?category=E2E%20Cat")).prompts.length === 2, "category filter");
  ok((await list("?tag=edited-tag")).prompts.length === 2, "tag filter");
  ok((await list("?model=claude&category=E2E%20Cat")).prompts.length === 2, "model + category filter combined");
  ok((await list("?q=%22%20OR%20%5E*(")).status !== 500, "weird search characters don't crash");
  ok((await list("?sort=title")).prompts.length > 0, "sort by title");

  // delete
  ok((await call(`/api/prompts/${dupId}`, { method: "DELETE" })).status === 200, "delete prompt");
  ok((await call(`/api/prompts/${dupId}`)).status === 404, "deleted prompt is gone");
  ok((await call(`/api/prompts/${dupId}`, { method: "DELETE" })).status === 404, "deleting twice returns 404");

  // exports
  r = await call("/api/export?format=json");
  const exp = JSON.parse(r.text);
  ok(r.res.headers.get("content-disposition")?.includes(".json") && exp.prompts.some((p) => p.id === id), "JSON export");
  r = await call("/api/export?format=csv");
  ok(r.res.headers.get("content-disposition")?.includes(".csv") && r.text.includes("E2E Haiku Helper v2"), "CSV export");
  const csvExport = r.text;

  // JSON import (preview then commit; duplicates flagged; invalid flagged)
  const jsonFile = JSON.stringify([
    { title: "Imp J1", prompt_text: "json prompt one", category: "ImpCat", tags: ["a", "b"], recommended_model: "Gemini" },
    { title: "Imp J2", prompt: "json prompt two, with \"quotes\" and\nnewline", tags: "x;y" },
    { title: "bad row no text" },
    { title: "E2E Haiku Helper v2", prompt_text: "dupe by title" },
  ]);
  r = await call("/api/import/preview", { method: "POST", json: { filename: "t.json", content: jsonFile } });
  const st = r.data.records?.map((x) => x.status);
  ok(JSON.stringify(st) === JSON.stringify(["ok", "ok", "invalid", "duplicate"]), "JSON import preview (ok/ok/invalid/duplicate)", JSON.stringify(st ?? r.data));
  const toImport = r.data.records.filter((x) => x.status === "ok").map((x) => x.record);
  r = await call("/api/import/commit", { method: "POST", json: { records: toImport } });
  ok(r.data.imported === 2 && r.data.backup, "JSON import commit + auto-backup", JSON.stringify(r.data));
  r = await list("?q=Imp%20J2");
  ok(r.prompts[0]?.promptText.includes('"quotes"') && r.prompts[0].promptText.includes("\n") && r.prompts[0].tags.length === 2, "imported text/quotes/newlines/tags intact");

  // CSV import (quoted commas/newlines, BOM)
  const csv = "﻿title,prompt_text,category,tags,recommended_model,favorite\r\n" +
    '"Imp C1","Line one, with comma\nLine two ""quoted""",CsvCat,"t1; t2",ChatGPT,true\r\n' +
    "Imp C2,simple text,CsvCat,t3,Any,no\r\n";
  r = await call("/api/import/preview", { method: "POST", json: { filename: "t.csv", content: csv } });
  ok(r.data.records?.length === 2 && r.data.records.every((x) => x.status === "ok"), "CSV import preview");
  r = await call("/api/import/commit", { method: "POST", json: { records: r.data.records.map((x) => x.record) } });
  ok(r.data.imported === 2, "CSV import commit");
  r = await list("?q=Imp%20C1");
  ok(r.prompts[0]?.promptText === 'Line one, with comma\nLine two "quoted"' && r.prompts[0].favorite === true, "CSV quoted fields + favorite flag parsed");
  r = await call("/api/import/preview", { method: "POST", json: { filename: "bad.json", content: "{not json" } });
  ok(!!r.data.error, "malformed file gives a friendly error");

  // round trip: export -> import into the same library flags everything as duplicates
  r = await call("/api/import/preview", { method: "POST", json: { filename: "x.csv", content: csvExport } });
  ok(r.data.records?.length > 0 && r.data.records.every((x) => x.status === "duplicate"), "export CSV re-imports as all-duplicates (lossless round trip)");
  r = await call("/api/import/preview", { method: "POST", json: { filename: "x.json", content: JSON.stringify(exp) } });
  ok(r.data.records?.length > 0 && r.data.records.every((x) => x.status === "duplicate"), "export JSON re-imports as all-duplicates");

  // security guard
  r = await fetch(BASE + "/api/prompts", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://evil.example" }, body: JSON.stringify({ title: "x", promptText: "x" }) });
  ok(r.status === 403, "cross-site write blocked");
  r = await fetch(BASE + "/api/prompts", { headers: { Host: "evil.example" } }).catch(() => null);
  // (fetch can't override Host; covered by manual curl check)

  // manual backup + remove examples
  r = await call("/api/admin", { method: "POST", json: { action: "backup" } });
  ok(!!r.data.backup, "manual backup");
  r = await call("/api/admin", { method: "POST", json: { action: "remove-examples" } });
  ok(r.data.removed === seedCount, "remove example prompts only", JSON.stringify(r.data));
  r = await list();
  ok(r.prompts.every((p) => !p.isSeed) && r.prompts.some((p) => p.id === id), "user prompts survive example removal");
  console.log("COUNT_AFTER", r.facets.total);
}
if (phase === "persist") {
  const r = await list();
  ok(r.prompts.some((p) => p.title === "E2E Haiku Helper v2" && p.favorite && p.usageCount === 1), "data persisted across restart (favorite, usage, edit)");
  ok(r.prompts.some((p) => p.title === "Imp C1"), "imported data persisted across restart");
  console.log("COUNT_AFTER", r.facets.total);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
