import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.PROMPT_LIBRARY_DATA_DIR ?? path.join(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "prompts.db");
const MIGRATIONS_DIR = path.join(process.cwd(), "lib", "db", "migrations");

function migrate(db: Database.Database) {
  const current = db.pragma("user_version", { simple: true }) as number;
  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => /^\d+_.*\.sql$/.test(f)).sort();
  for (const file of files) {
    const version = parseInt(file, 10);
    if (version <= current) continue;
    // Back up before changing an existing database's structure.
    if (current > 0) fs.copyFileSync(DB_PATH, `${DB_PATH}.pre-migration-${version}.bak`);
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    db.transaction(() => {
      db.exec(sql);
      db.pragma(`user_version = ${version}`);
    })();
  }
}

const g = globalThis as unknown as { __promptDb?: Database.Database };

export function getDb(): Database.Database {
  if (!g.__promptDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.pragma("synchronous = NORMAL");
    migrate(db);
    g.__promptDb = db;
  }
  return g.__promptDb;
}
