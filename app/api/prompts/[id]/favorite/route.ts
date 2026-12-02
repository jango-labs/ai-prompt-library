import { setFavorite } from "@/lib/data/prompts";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { favorite } = await req.json();
  return setFavorite(Number((await params).id), !!favorite) ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
