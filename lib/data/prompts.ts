import { getDb } from "@/lib/db";
import { BM25_WEIGHTS, buildMatch, invalidateVocabulary } from "@/lib/search";
import type { Facets, ListFilters, Prompt, PromptInput } from "./types";

type Row = {
  id: number; title: string; prompt_text: string; description: string; category: string;
  subcategory: string; recommended_model: string; favorite: number; source: string; notes: string;
  usage_count: number; last_used_at: string | null; is_seed: number; meta: string;
  created_at: string; updated_at: string; tags: string | null;
};

const TAG_SQL = `(SELECT group_concat(t.name, char(31)) FROM prompt_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.prompt_id = p.id)`;
const SELECT = `SELECT p.*, ${TAG_SQL} AS tags FROM prompts p`;

function toPrompt(r: Row): Prompt {
  let meta: Record<string, unknown> = {};
  try { meta = JSON.parse(r.meta); } catch { /* keep empty */ }
  return {
    id: r.id, title: r.title, promptText: r.prompt_text, description: r.description,
    category: r.category, subcategory: r.subcategory,
    tags: r.tags ? r.tags.split("\u001f").sort((a, b) => a.localeCompare(b)) : [],
    recommendedModel: r.recommended_model, favorite: !!r.favorite, source: r.source, notes: r.notes,
    usageCount: r.usage_count, lastUsedAt: r.last_used_at, isSeed: !!r.is_seed, meta,
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

export function cleanTags(tags: string[] | undefined): string[] {
  const out = new Map<string, string>();
  for (const t of tags ?? []) {
    const v = t.trim().replace(/\s+/g, " ");
    if (v && !out.has(v.toLowerCase())) out.set(v.toLowerCase(), v);
  }
  return [...out.values()];
}

function setTags(promptId: number, tags: string[]) {
  const db = getDb();
  db.prepare("DELETE FROM prompt_tags WHERE prompt_id = ?").run(promptId);
  const ins = db.prepare("INSERT OR IGNORE INTO tags(name) VALUES (?)");
  const get = db.prepare("SELECT id FROM tags WHERE name = ?");
  const link = db.prepare("INSERT OR IGNORE INTO prompt_tags(prompt_id, tag_id) VALUES (?, ?)");
  for (const t of tags) {
    ins.run(t);
    link.run(promptId, (get.get(t) as { id: number }).id);
  }
  db.exec("DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM prompt_tags)");
}

export function createPrompt(input: PromptInput): Prompt {
  const db = getDb();
  const tags = cleanTags(input.tags);
  const id = db.transaction(() => {
    const info = db.prepare(
      `INSERT INTO prompts (title, prompt_text, description, category, subcategory, tags_text,
        recommended_model, favorite, source, notes, is_seed, meta)
       VALUES (@title, @prompt_text, @description, @category, @subcategory, @tags_text,
        @model, @favorite, @source, @notes, @is_seed, @meta)`
    ).run({
      title: input.title.trim(), prompt_text: input.promptText, description: input.description?.trim() ?? "",
      category: input.category?.trim() ?? "", subcategory: input.subcategory?.trim() ?? "",
      tags_text: tags.join(" "), model: input.recommendedModel?.trim() || "Any",
      favorite: input.favorite ? 1 : 0, source: input.source?.trim() ?? "", notes: input.notes ?? "",
      is_seed: input.isSeed ? 1 : 0, meta: JSON.stringify(input.meta ?? {}),
    });
    const newId = Number(info.lastInsertRowid);
    setTags(newId, tags);
    return newId;
  })();
  invalidateVocabulary();
  return getPrompt(id)!;
}

export function updatePrompt(id: number, input: PromptInput): Prompt | null {
  const db = getDb();
  const tags = cleanTags(input.tags);
  const changed = db.transaction(() => {
    const info = db.prepare(
      `UPDATE prompts SET title=@title, prompt_text=@prompt_text, description=@description, category=@category,
        subcategory=@subcategory, tags_text=@tags_text, recommended_model=@model, source=@source, notes=@notes,
        updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=@id`
    ).run({
      id, title: input.title.trim(), prompt_text: input.promptText, description: input.description?.trim() ?? "",
      category: input.category?.trim() ?? "", subcategory: input.subcategory?.trim() ?? "",
      tags_text: tags.join(" "), model: input.recommendedModel?.trim() || "Any",
      source: input.source?.trim() ?? "", notes: input.notes ?? "",
    });
    if (info.changes) setTags(id, tags);
    return info.changes;
  })();
  invalidateVocabulary();
  return changed ? getPrompt(id) : null;
}

export function getPrompt(id: number): Prompt | null {
  const row = getDb().prepare(`${SELECT} WHERE p.id = ?`).get(id) as Row | undefined;
  return row ? toPrompt(row) : null;
}

export function deletePrompt(id: number): boolean {
  const ok = getDb().prepare("DELETE FROM prompts WHERE id = ?").run(id).changes > 0;
  getDb().exec("DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM prompt_tags)");
  invalidateVocabulary();
  return ok;
}

export function duplicatePrompt(id: number): Prompt | null {
  const p = getPrompt(id);
  if (!p) return null;
  return createPrompt({ ...p, title: `${p.title} (copy)`, favorite: false, isSeed: false });
}

export function setFavorite(id: number, favorite: boolean): boolean {
  return getDb().prepare("UPDATE prompts SET favorite = ? WHERE id = ?").run(favorite ? 1 : 0, id).changes > 0;
}

export function recordUse(id: number): void {
  getDb().prepare(
    "UPDATE prompts SET usage_count = usage_count + 1, last_used_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  ).run(id);
}

export function listPrompts(f: ListFilters = {}): Prompt[] {
  const db = getDb();
  const where: string[] = [];
  const params: unknown[] = [];
  const match = f.q?.trim() ? buildMatch(db, f.q) : null;
  const searching = !!f.q?.trim();
  if (searching && !match) return [];

  if (f.view === "favorites") where.push("p.favorite = 1");
  if (f.view === "recent") where.push("p.last_used_at IS NOT NULL");
  if (f.category) { where.push("p.category = ?"); params.push(f.category); }
  if (f.model) { where.push("p.recommended_model = ? COLLATE NOCASE"); params.push(f.model); }
  for (const t of f.tags ?? []) {
    where.push("EXISTS (SELECT 1 FROM prompt_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.prompt_id = p.id AND t.name = ? COLLATE NOCASE)");
    params.push(t);
  }

  const sort = f.sort ?? (match ? "relevance" : f.view === "recent" ? "used" : "updated");
  const order: Record<string, string> = {
    relevance: match ? "rank" : "p.updated_at DESC",
    updated: "p.updated_at DESC", created: "p.created_at DESC",
    title: "p.title COLLATE NOCASE ASC", used: "p.last_used_at DESC, p.usage_count DESC",
  };
  const limit = Math.min(f.limit ?? 1000, 5000);

  const whereSql = where.length ? " AND " + where.join(" AND ") : "";
  const run = (m: string, orderBy: string, exclude: number[] = []) =>
    db.prepare(
      `SELECT p.*, ${TAG_SQL} AS tags, bm25(prompts_fts, ${BM25_WEIGHTS}) AS rank
       FROM prompts_fts JOIN prompts p ON p.id = prompts_fts.rowid
       WHERE prompts_fts MATCH ? ${whereSql}${exclude.length ? ` AND p.id NOT IN (${exclude.join(",")})` : ""}
       ORDER BY ${orderBy} LIMIT ${limit}`
    ).all(m, ...params) as Row[];

  if (match) {
    let rows: Row[];
    if (sort === "relevance") {
      // Words you actually typed rank first; synonym / typo-fix matches follow.
      rows = match.exact ? run(match.exact, "rank") : [];
      if (match.loose) rows = rows.concat(run(match.loose, "rank", rows.map((r) => r.id)));
    } else {
      rows = run(match.all, order[sort]);
    }
    return rows.slice(0, limit).map(toPrompt);
  }
  const sql = `${SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order[sort] === "rank" ? "p.updated_at DESC" : order[sort]} LIMIT ${limit}`;
  return (db.prepare(sql).all(...params) as Row[]).map(toPrompt);
}

export function getFacets(): Facets {
  const db = getDb();
  const one = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  return {
    total: one("SELECT count(*) n FROM prompts"),
    favorites: one("SELECT count(*) n FROM prompts WHERE favorite = 1"),
    categories: db.prepare("SELECT category name, count(*) count FROM prompts WHERE category <> '' GROUP BY category ORDER BY category COLLATE NOCASE").all() as Facets["categories"],
    models: db.prepare("SELECT recommended_model name, count(*) count FROM prompts GROUP BY recommended_model ORDER BY count DESC").all() as Facets["models"],
    tags: db.prepare("SELECT t.name, count(*) count FROM tags t JOIN prompt_tags pt ON pt.tag_id = t.id GROUP BY t.id ORDER BY count DESC, t.name COLLATE NOCASE LIMIT 60").all() as Facets["tags"],
  };
}

export function findDuplicate(title: string, promptText: string): Prompt | null {
  const row = getDb().prepare(`${SELECT} WHERE p.title = ? COLLATE NOCASE OR p.prompt_text = ? LIMIT 1`).get(title.trim(), promptText) as Row | undefined;
  return row ? toPrompt(row) : null;
}

export function deleteSeedPrompts(): number {
  const n = getDb().prepare("DELETE FROM prompts WHERE is_seed = 1").run().changes;
  getDb().exec("DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM prompt_tags)");
  invalidateVocabulary();
  return n;
}
