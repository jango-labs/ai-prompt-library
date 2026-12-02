import { commitImport } from "@/lib/data/importexport";
import { invalidateVocabulary } from "@/lib/search";
export async function POST(req: Request) {
  try {
    const { records } = await req.json();
    const result = commitImport(records);
    invalidateVocabulary();
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: `Import failed and nothing was changed: ${(e as Error).message}` }, { status: 500 });
  }
}
