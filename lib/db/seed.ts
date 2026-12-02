import { getDb } from "./index";
import { createPrompt } from "@/lib/data/prompts";
import type { PromptInput } from "@/lib/data/types";

// All example prompts are flagged is_seed = 1 so they can be removed in one click/command.
const SEED: PromptInput[] = [
  {
    title: "Federal RFP Compliance Matrix Builder",
    category: "Proposal Management", subcategory: "Compliance",
    description: "Turns a federal RFP's Sections L and M into a requirement-by-requirement compliance matrix.",
    tags: ["rfp", "compliance", "section l", "section m", "federal"],
    recommendedModel: "Claude",
    promptText: `Act as a senior proposal manager supporting a federal capture team.

I will paste the text of an RFP (Sections C, L and M). Build a compliance matrix.

For every requirement, output a table row with:
1. Requirement ID (e.g., L.4.2.1)
2. Source section and page
3. Verbatim requirement text
4. Type: Shall / Should / Instruction / Evaluation criterion
5. Proposal volume and section where it will be addressed
6. Owner (leave blank)
7. Risk or ambiguity notes

After the table:
- List requirements that conflict with each other or with Section M.
- List page limits, formatting rules and submission mechanics in a checklist.
- Suggest 10 clarifying questions to submit to the contracting officer.

Do not invent requirements. If text is ambiguous, quote it and flag it.

RFP TEXT:
[paste here]`,
    notes: "Works best with the full L and M sections pasted, not summaries.",
  },
  {
    title: "Government Contracting Opportunity Go/No-Go Analysis",
    category: "Federal Contracting", subcategory: "Capture",
    description: "Scores a federal opportunity against fit, incumbent strength, price-to-win and resources.",
    tags: ["bid/no-bid", "capture", "gsa", "contract", "pwin"],
    recommendedModel: "ChatGPT",
    promptText: `You are a federal BD director running a Go/No-Go review.

Opportunity details:
- Agency / office: [ ]
- Contract vehicle: [GSA MAS / OASIS+ / GWAC / full & open]
- Estimated value and period of performance: [ ]
- Set-aside: [ ]
- Incumbent (if known): [ ]
- Our relevant past performance: [ ]

Score each factor 1-5 with a two-sentence justification:
Customer relationship, Technical fit, Past performance relevance, Incumbent position, Competitive landscape, Price-to-win, Teaming needs, Resource availability, Strategic value.

Then provide: weighted Pwin estimate, top 3 risks with mitigations, a recommendation (Bid / No-Bid / Bid with conditions), and the 5 actions needed in the next 14 days.`,
  },
  {
    title: "Deep Research Brief on Any Topic",
    category: "Research", subcategory: "Analysis",
    description: "Produces a structured research report with sources, competing viewpoints and open questions.",
    tags: ["research", "analysis", "report", "sources", "summary"],
    recommendedModel: "Gemini",
    promptText: `Research the following topic and produce a briefing for a busy executive.

Topic: [topic]
Audience: [who will read this]
Decision it supports: [decision]

Structure:
1. Executive summary (5 bullets)
2. Background and key definitions
3. Current state: facts, figures, and dates, each with a source
4. Competing viewpoints and where the evidence is strongest
5. Risks, unknowns, and what would change the conclusion
6. Recommended next steps
7. Source list with links and a reliability note for each

Rules: separate facts from inference, state your confidence level, and say clearly when you could not verify something.`,
  },
  {
    title: "Find Cheap Flights and Airfare Deals",
    category: "Travel", subcategory: "Flights",
    description: "Plans a flight search strategy and compares fares across dates, airports and booking methods.",
    tags: ["airfare", "flights", "travel deals", "fare comparison", "trip planning"],
    recommendedModel: "ChatGPT", favorite: true,
    promptText: `Help me find the best airfare for this trip.

Origin: [city / airports]
Destination: [city / airports]
Dates: [exact or flexible window]
Travelers: [number]
Cabin: [economy / premium / business]
Priorities: [price / fewest stops / specific airline / miles]

Please:
1. Suggest nearby airports and alternate dates that could lower the fare.
2. Explain the cheapest days and times to fly on this route.
3. List the best search tools to compare fares and what to set in each.
4. Tell me whether to book now or wait, and what fare alerts to set.
5. Flag baggage fees, basic-economy restrictions and hidden costs.
6. Suggest credit-card or loyalty points options if relevant.

Finish with a short comparison table and your top recommendation.`,
  },
  {
    title: "Monthly Personal Budget Review",
    category: "Finance", subcategory: "Budgeting",
    description: "Analyzes pasted transactions, finds overspending and proposes a realistic budget for next month.",
    tags: ["budget", "spending", "savings", "monthly review"],
    recommendedModel: "Claude",
    promptText: `Act as a careful personal finance coach. I am not asking for investment advice, only help understanding my spending.

Below are my last month's income and transactions (CSV or pasted list). 

1. Categorize every transaction.
2. Show total per category and percent of income.
3. Identify recurring subscriptions and anything that looks duplicated.
4. Point out the 3 largest opportunities to cut spending.
5. Propose a budget for next month using a 50/30/20 starting point adjusted to my numbers.
6. List questions you need answered before being confident.

DATA:
[paste here]`,
    notes: "Remove account numbers before pasting.",
  },
  {
    title: "Cinematic Portrait Lighting Prompt",
    category: "Photography", subcategory: "Image Generation",
    description: "Midjourney-style prompt for moody, cinematic studio portrait lighting.",
    tags: ["portrait", "lighting", "cinematic", "midjourney", "image prompt"],
    recommendedModel: "Any",
    promptText: `cinematic studio portrait of [subject], Rembrandt lighting with a soft key light at 45 degrees, subtle rim light, deep shadows, shallow depth of field, 85mm f/1.4 lens, film grain, muted teal and amber color grade, high detail skin texture, dark textured backdrop --ar 4:5 --style raw --v 6`,
  },
];

export function ensureSeeded() {
  const db = getDb();
  const done = db.prepare("SELECT value FROM app_settings WHERE key = 'seeded'").get();
  if (done) return;
  const count = (db.prepare("SELECT count(*) n FROM prompts").get() as { n: number }).n;
  db.transaction(() => {
    if (count === 0) SEED.forEach((p) => createPrompt({ ...p, isSeed: true }));
    db.prepare("INSERT INTO app_settings(key,value) VALUES ('seeded','1')").run();
  })();
}
