import { duplicatePrompt } from "@/lib/data/prompts";
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = duplicatePrompt(Number((await params).id));
  return p ? Response.json(p, { status: 201 }) : Response.json({ error: "Not found" }, { status: 404 });
}
