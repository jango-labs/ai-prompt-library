CREATE TABLE prompts (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  title            TEXT NOT NULL,
  prompt_text      TEXT NOT NULL,
  description      TEXT NOT NULL DEFAULT '',
  category         TEXT NOT NULL DEFAULT '',
  subcategory      TEXT NOT NULL DEFAULT '',
  tags_text        TEXT NOT NULL DEFAULT '',   -- space-joined copy of tags, kept in sync by the app; feeds search
  recommended_model TEXT NOT NULL DEFAULT 'Any',
  favorite         INTEGER NOT NULL DEFAULT 0,
  source           TEXT NOT NULL DEFAULT '',
  notes            TEXT NOT NULL DEFAULT '',
  usage_count      INTEGER NOT NULL DEFAULT 0,
  last_used_at     TEXT,
  is_seed          INTEGER NOT NULL DEFAULT 0, -- 1 = example data, removable
  meta             TEXT NOT NULL DEFAULT '{}', -- JSON bag for future fields
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_prompts_category ON prompts(category);
CREATE INDEX idx_prompts_model ON prompts(recommended_model);
CREATE INDEX idx_prompts_favorite ON prompts(favorite);
CREATE INDEX idx_prompts_last_used ON prompts(last_used_at);

CREATE TABLE tags (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);
CREATE TABLE prompt_tags (
  prompt_id INTEGER NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
  tag_id    INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (prompt_id, tag_id)
);
CREATE INDEX idx_prompt_tags_tag ON prompt_tags(tag_id);

-- Full-text index (external content: no duplicate storage of prompt text)
CREATE VIRTUAL TABLE prompts_fts USING fts5(
  title, tags_text, category, subcategory, description, prompt_text,
  content='prompts', content_rowid='id',
  tokenize='porter unicode61 remove_diacritics 2'
);
CREATE TRIGGER prompts_ai AFTER INSERT ON prompts BEGIN
  INSERT INTO prompts_fts(rowid,title,tags_text,category,subcategory,description,prompt_text)
  VALUES (new.id,new.title,new.tags_text,new.category,new.subcategory,new.description,new.prompt_text);
END;
CREATE TRIGGER prompts_ad AFTER DELETE ON prompts BEGIN
  INSERT INTO prompts_fts(prompts_fts,rowid,title,tags_text,category,subcategory,description,prompt_text)
  VALUES ('delete',old.id,old.title,old.tags_text,old.category,old.subcategory,old.description,old.prompt_text);
END;
CREATE TRIGGER prompts_au AFTER UPDATE OF title,tags_text,category,subcategory,description,prompt_text ON prompts BEGIN
  INSERT INTO prompts_fts(prompts_fts,rowid,title,tags_text,category,subcategory,description,prompt_text)
  VALUES ('delete',old.id,old.title,old.tags_text,old.category,old.subcategory,old.description,old.prompt_text);
  INSERT INTO prompts_fts(rowid,title,tags_text,category,subcategory,description,prompt_text)
  VALUES (new.id,new.title,new.tags_text,new.category,new.subcategory,new.description,new.prompt_text);
END;

CREATE TABLE app_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
