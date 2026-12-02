import type Database from "better-sqlite3";
import { synonymsOf } from "./synonyms";

/**
 * Search is isolated behind this module. To add local semantic (embedding) search later,
 * implement another provider that returns ranked ids and merge it in `buildMatch`'s caller
 * (lib/data/prompts.ts) — nothing else in the app needs to change.
 */

// bm25 column weights, in the order of the FTS columns:
// title, tags_text, category, subcategory, description, prompt_text
export const BM25_WEIGHTS = "10.0, 8.0, 6.0, 3.0, 3.0, 1.0";

const STOP = new Set(["a", "an", "the", "and", "or", "of", "for", "to", "in", "on", "with", "my", "me", "i", "is", "are", "be", "how", "do"]);

function tokenize(q: string): string[] {
  return (q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((t) => !STOP.has(t));
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1); // swapped letters
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

// Vocabulary of indexed words, used for typo tolerance. Cached; refreshed when the library changes.
let vocab: { words: string[]; stamp: number } | null = null;
export function invalidateVocabulary() { vocab = null; }

function getVocab(db: Database.Database): string[] {
  if (!vocab) {
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS temp.prompts_vocab USING fts5vocab(main, prompts_fts, 'row')");
    const rows = db.prepare("SELECT term FROM temp.prompts_vocab WHERE length(term) >= 4").all() as { term: string }[];
    vocab = { words: rows.map((r) => r.term), stamp: Date.now() };
  }
  return vocab.words;
}

const quote = (t: string) => `"${t.replace(/"/g, '""')}"`;

/** Turns what the user typed into an FTS5 MATCH expression, or null if nothing searchable. */
export type Match = { exact: string | null; loose: string | null; all: string };

export function buildMatch(db: Database.Database, query: string): Match | null {
  const tokens = tokenize(query);
  if (!tokens.length) return null;
  const words = getVocab(db);
  const exact: string[] = [];   // what was typed: searched everywhere, including long prompt text
  const loose: string[] = [];   // synonyms and typo fixes: searched only in title/tags/category/description
  const seen = new Set<string>();
  const add = (term: string, prefix: boolean, list: string[] = loose) => {
    const key = term + (prefix ? "*" : "");
    if (seen.has(key)) return;
    seen.add(key);
    list.push(prefix ? `${quote(term)} *` : quote(term));
  };
  tokens.forEach((t, i) => {
    const isLast = i === tokens.length - 1;
    add(t, isLast && t.length >= 2, exact);          // prefix match while still typing the last word
    for (const s of synonymsOf(t)) add(s, false);
    if (t.length >= 4) {                       // typo tolerance via vocabulary
      const max = t.length >= 7 ? 2 : 1;
      // Keep the closest candidates (not simply the first ones alphabetically), at most four.
      const near: { w: string; d: number }[] = [];
      for (const w of words) {
        if (w === t) continue;
        // Indexed words are Porter stems ("summarize" is stored as "summari"), so also compare the typed word's
        // leading characters with the stem; otherwise a typo in a word whose stem is shorter never matches.
        let d = editDistance(t, w, max);
        if (d > max && w.length >= 4 && t.length > w.length) d = editDistance(t.slice(0, w.length), w, max) + 0.5;
        if (d <= max + 0.5) near.push({ w, d });
      }
      near.sort((a, b) => a.d - b.d || a.w.localeCompare(b.w)).slice(0, 4).forEach(({ w }) => add(w, true));   // prefix: the query is stemmed again, so match the stem as a prefix
    }
  });
  const e = exact.length ? exact.join(" OR ") : null;
  const l = loose.length ? `{title tags_text category subcategory description} : (${loose.join(" OR ")})` : null;
  return { exact: e, loose: l, all: [e, l].filter(Boolean).join(" OR ") };
}
