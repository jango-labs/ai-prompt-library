// Fills a SCRATCH Prompt Library (never the live one) with invented prompts for design review: node scripts/seed-synthetic.mjs http://127.0.0.1:3016
const BASE = process.argv[2] ?? "http://127.0.0.1:3016";
const cats = ["Writing", "Research", "Coding", "Photography", "Planning", "Analysis"];
const models = ["Claude", "ChatGPT", "Gemini", "Local"];
const verbs = ["Summarize", "Critique", "Outline", "Rewrite", "Explain", "Compare", "Draft", "Review", "Plan", "Translate"];
const things = ["a project brief", "a long article", "a shot list", "a code change", "a meeting", "a contract clause", "a travel itinerary", "a lens comparison", "a research plan", "a weekly review"];
for (let i = 0; i < 34; i++) {
  const v = verbs[i % verbs.length], t = things[(i * 3) % things.length], c = cats[i % cats.length];
  const r = await fetch(BASE + "/api/prompts", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({
    title: `${v} ${t}`, promptText: `${v} {topic} for {audience}.\n\nKeep it under {length} words, list assumptions first, and end with next steps.\n\nContext: [NAME] needs a clear, practical result.`,
    description: `A reusable ${c.toLowerCase()} prompt (synthetic sample ${i + 1}).`, category: c, tags: [c.toLowerCase(), i % 2 ? "weekly" : "reusable", i % 5 === 0 ? "favorite-candidate" : "draft"], recommendedModel: models[i % models.length] }) });
  if (!r.ok) throw new Error(`seed ${i}: ${r.status}`);
  if (i % 6 === 0) { const j = await r.json(); await fetch(`${BASE}/api/prompts/${j.id ?? j.prompt?.id}/favorite`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ favorite: true }) }); }
}
console.log("seeded");
