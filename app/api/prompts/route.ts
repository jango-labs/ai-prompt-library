import { ensureSeeded } from "@/lib/db/seed";
import { createPrompt, getFacets, listPrompts } from "@/lib/data/prompts";
import type { SortKey } from "@/lib/data/types";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  ensureSeeded();
  const sp = new URL(req.url).searchParams;
  const view = sp.get("view");
  const prompts = listPrompts({
    q: sp.get("q") ?? undefined,
    view: view === "favorites" || view === "recent" ? view : "all",
    category: sp.get("category") ?? undefined,
    model: sp.get("model") ?? undefined,
    tags: sp.getAll("tag"),
    sort: (sp.get("sort") as SortKey) || undefined,
  });
  return Response.json({ prompts, facets: getFacets() });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body?.title?.trim() || !body?.promptText?.trim()) return Response.json({ error: "Title and prompt text are required." }, { status: 400 });
  return Response.json(createPrompt(body), { status: 201 });
}
