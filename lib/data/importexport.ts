import { getDb } from "@/lib/db";
import { parseCsv, toCsv } from "./csv";
import { cleanTags, createPrompt, findDuplicate, listPrompts } from "./prompts";
import type { PromptInput } from "./types";
import fs from "node:fs";
import path from "node:path";
import { DB_PATH } from "@/lib/db";

export type ParsedRecord = {
  row: number;
  status: "ok" | "invalid" | "duplicate";
  problem?: string;
  duplicateOf?: string;
  record: PromptInput | null;
};

const pick = (o: Record<string, unknown>, ...keys: string[]) => {
  const lower = new Map(Object.entries(o).map(([k, v]) => [k.toLowerCase().replace(/[\s-]+/g, "_"), v]));
  for (const k of keys) { const v = lower.get(k); if (v !== undefined && v !== null && String(v).trim() !== "") return v; }
  return undefined;
};

function toTags(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") return v.split(/[;,|]/);
  return [];
}

function normalize(o: Record<string, unknown>): PromptInput | string {
  const title = pick(o, "title", "name");
  const text = pick(o, "prompt_text", "prompt", "text", "body", "content");
  if (!text) return "Missing prompt text";
  const fav = pick(o, "favorite", "favourite", "starred");
  return {
    title: String(title ?? String(text).split("\n")[0].slice(0, 80)).trim() || "Untitled prompt",
    promptText: String(text),
    description: String(pick(o, "description", "summary") ?? ""),
    category: String(pick(o, "category") ?? ""),
    subcategory: String(pick(o, "subcategory", "sub_category") ?? ""),
    tags: cleanTags(toTags(pick(o, "tags", "tag", "keywords"))),
    recommendedModel: String(pick(o, "recommended_model", "model", "ai_model") ?? "Any"),
    favorite: fav !== undefined && /^(1|true|yes|y)$/i.test(String(fav)),
    source: String(pick(o, "source") ?? ""),
    notes: String(pick(o, "notes", "note") ?? ""),
  };
}

export function parseImport(filename: string, content: string): { records: ParsedRecord[]; error?: string } {
  let raws: Record<string, unknown>[];
  const isJson = /\.json$/i.test(filename) || /^\s*[[{]/.test(content);
  try {
    if (isJson) {
      const data = JSON.parse(content);
      const arr = Array.isArray(data) ? data : Array.isArray(data?.prompts) ? data.prompts : null;
      if (!arr) return { records: [], error: "JSON must be a list of prompts, or an object with a \"prompts\" list." };
      raws = arr;
    } else {
      const rows = parseCsv(content);
      if (rows.length < 2) return { records: [], error: "The CSV needs a header row and at least one prompt." };
      const head = rows[0].map((h) => h.trim());
      raws = rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
    }
  } catch (e) {
    return { records: [], error: `Could not read the file: ${(e as Error).message}` };
  }

  const seenTitles = new Set<string>();
  const seenTexts = new Set<string>();
  const records = raws.map((raw, i): ParsedRecord => {
    const row = i + 1;
    if (!raw || typeof raw !== "object") return { row, status: "invalid", problem: "Not a prompt record", record: null };
    const n = normalize(raw as Record<string, unknown>);
    if (typeof n === "string") return { row, status: "invalid", problem: n, record: null };
    const dup = findDuplicate(n.title, n.promptText);
    const inFile = seenTitles.has(n.title.toLowerCase()) || seenTexts.has(n.promptText);
    seenTitles.add(n.title.toLowerCase()); seenTexts.add(n.promptText);
    if (dup) return { row, status: "duplicate", duplicateOf: dup.title, record: n };
    if (inFile) return { row, status: "duplicate", duplicateOf: "another row in this file", record: n };
    return { row, status: "ok", record: n };
  });
  return { records };
}

export function backupDatabase(label: string): string {
  const dir = path.join(path.dirname(DB_PATH), "backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `prompts-${label}-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
  getDb().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  return file;
}

export function commitImport(records: PromptInput[]): { imported: number; failed: number; backup: string } {
  const backup = backupDatabase("before-import");
  const db = getDb();
  let imported = 0, failed = 0;
  // All-or-nothing: if anything throws, nothing is imported.
  db.transaction(() => {
    for (const r of records) {
      if (!r?.title || !r?.promptText) { failed++; continue; }
      createPrompt({ ...r, isSeed: false });
      imported++;
    }
  })();
  return { imported, failed, backup };
}

export function exportJson(): string {
  const prompts = listPrompts({ sort: "created", limit: 5000 }).map((p) => ({
    id: p.id, title: p.title, prompt_text: p.promptText, description: p.description,
    category: p.category, subcategory: p.subcategory, tags: p.tags, recommended_model: p.recommendedModel,
    favorite: p.favorite, source: p.source, notes: p.notes, usage_count: p.usageCount,
    last_used_at: p.lastUsedAt, is_seed: p.isSeed, meta: p.meta, created_at: p.createdAt, updated_at: p.updatedAt,
  }));
  return JSON.stringify({ format: "prompt-library-export", version: 1, exported_at: new Date().toISOString(), prompts }, null, 2);
}

export function exportCsv(): string {
  const ps = listPrompts({ sort: "created", limit: 5000 });
  return toCsv([
    ["title", "prompt_text", "description", "category", "subcategory", "tags", "recommended_model", "favorite", "source", "notes", "usage_count", "last_used_at", "created_at", "updated_at"],
    ...ps.map((p) => [p.title, p.promptText, p.description, p.category, p.subcategory, p.tags.join("; "), p.recommendedModel, p.favorite ? "true" : "false", p.source, p.notes, p.usageCount, p.lastUsedAt, p.createdAt, p.updatedAt]),
  ]);
}
