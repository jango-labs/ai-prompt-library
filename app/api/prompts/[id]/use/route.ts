import { recordUse } from "@/lib/data/prompts";
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  recordUse(Number((await params).id));
  return Response.json({ ok: true });
}
