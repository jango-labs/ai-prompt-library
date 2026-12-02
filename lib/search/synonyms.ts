// Small hand-tuned concept map so related words find each other without any AI service.
// Each group is a set of words that should be treated as related. Edit freely.
const GROUPS: string[][] = [
  ["airfare", "flight", "flights", "fare", "fares", "airline", "airlines", "airport", "ticket", "tickets", "fly"],
  ["travel", "trip", "trips", "vacation", "itinerary", "destination", "tour", "guidebook", "holiday"],
  ["deal", "deals", "discount", "cheap", "savings", "bargain", "offer", "price", "pricing"],
  ["hotel", "lodging", "accommodation", "stay"],
  ["proposal", "rfp", "bid", "response", "solicitation", "capture"],
  ["federal", "government", "gov", "agency", "gsa", "far", "dod"],
  ["contract", "contracting", "procurement", "acquisition", "award"],
  ["resume", "cv", "linkedin", "job", "career", "hiring"],
  ["finance", "financial", "budget", "money", "tax", "taxes", "accounting"],
  ["photo", "photography", "photograph", "portrait", "camera", "lighting", "image", "picture"],
  ["research", "analysis", "analyze", "study", "investigate", "competitive", "competitor"],
  ["video", "youtube", "shorts", "reel", "film", "cinematic"],
  ["website", "web", "site", "wordpress", "landing", "html"],
  ["write", "writing", "draft", "author", "book", "ebook", "content", "copy"],
  ["social", "instagram", "caption", "post", "calendar"],
  ["agent", "agents", "assistant", "automation", "workflow"],
  ["design", "logo", "interior", "room", "branding"],
  ["workout", "fitness", "exercise", "training", "gym"],
  ["language", "fluency", "translate", "translation", "learn"],
  ["spreadsheet", "excel", "xlsx", "dashboard", "chart", "data", "viz"],
];

const index = new Map<string, Set<string>>();
for (const g of GROUPS) for (const w of g) {
  const s = index.get(w) ?? new Set<string>();
  g.forEach((x) => x !== w && s.add(x));
  index.set(w, s);
}

export function synonymsOf(word: string): string[] {
  return [...(index.get(word) ?? [])];
}
