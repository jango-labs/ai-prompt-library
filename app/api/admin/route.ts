import { deleteSeedPrompts } from "@/lib/data/prompts";
import { backupDatabase } from "@/lib/data/importexport";
// POST {action:"backup"} — saves a consistent copy of the whole library into data/backups/.
// POST {action:"remove-examples"} — backs up first, then deletes only the built-in example prompts.
export async function POST(req: Request) {
  const { action } = await req.json();
  if (action === "remove-examples") {
    const backup = backupDatabase("before-remove-examples");
    return Response.json({ removed: deleteSeedPrompts(), backup });
  }
  if (action === "backup") {
    const file = backupDatabase("manual");
    return Response.json({ backup: file });
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
}
