import { deletePrompt, getPrompt, updatePrompt } from "@/lib/data/prompts";

type Ctx = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: Ctx) {
  const p = getPrompt(Number((await params).id));
  return p ? Response.json(p) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function PUT(req: Request, { params }: Ctx) {
  const body = await req.json();
  if (!body?.title?.trim() || !body?.promptText?.trim()) return Response.json({ error: "Title and prompt text are required." }, { status: 400 });
  const p = updatePrompt(Number((await params).id), body);
  return p ? Response.json(p) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function DELETE(_: Request, { params }: Ctx) {
  return deletePrompt(Number((await params).id)) ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
