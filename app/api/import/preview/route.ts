import { parseImport } from "@/lib/data/importexport";
export async function POST(req: Request) {
  const { filename = "", content = "" } = await req.json();
  return Response.json(parseImport(filename, content));
}
