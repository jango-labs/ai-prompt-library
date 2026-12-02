import { exportCsv, exportJson } from "@/lib/data/importexport";
export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const csv = new URL(req.url).searchParams.get("format") === "csv";
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv ? exportCsv() : exportJson(), {
    headers: {
      "Content-Type": csv ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="prompt-library-${stamp}.${csv ? "csv" : "json"}"`,
    },
  });
}
