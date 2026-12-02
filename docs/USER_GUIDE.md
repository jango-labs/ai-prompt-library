# User guide

A private prompt manager that runs only on your computer. No cloud, no account, no API keys, no tracking.
Your prompts live in one file: `data/prompts.db` (inside this folder).

Everything below is typed into **Terminal**. Open it with Spotlight (⌘ Space → "Terminal").
Your project folder is wherever you cloned the repository, for example:

    ~/prompt-library

## Start the Prompt Library

First time only, and after any update:

    cd ~/prompt-library
    npm install
    npm run build

Then, every time:

    cd ~/prompt-library
    npm start

Open **http://127.0.0.1:3000** in your browser. Leave the Terminal window open while you use the app.
The app only listens on your own Mac (127.0.0.1); other computers on your network cannot reach it.

## Stop it

Click the Terminal window and press **Control + C**. (Closing the window also stops it.)

## Start it again later

Same as above — `cd` into the folder and run `npm start`. You only need `npm run build` after the app code changes.

## Add prompts

Click **+ Add Prompt**. Title and prompt text are required; everything else is optional.
Categories and models autocomplete from what you already have; tags are comma-separated.
Open any prompt to Edit, Duplicate, Favorite, or Delete (delete asks for confirmation).
**Copy Prompt** copies the whole prompt. The "Copy & open" buttons copy it and open Claude / ChatGPT / Gemini in a new tab — then just paste.
Press **⌘K** to jump to search.

## Import my existing prompts

Click **Import**, choose a `.json` or `.csv` file, review the preview, then confirm.
The preview marks each row Ready, Likely duplicate, or Invalid, and nothing is saved until you confirm.
A backup copy of the library is made automatically right before every import, and an import is all-or-nothing.
Only the prompt text is required. Missing category/tags/description/model are simply left blank (model defaults to "Any").

The Import window has downloadable **JSON** and **CSV** templates. Minimal JSON example:

    [
      {
        "title": "Weekly report writer",
        "prompt_text": "Write a weekly status report from these notes: ...",
        "category": "Operations",
        "tags": ["report", "weekly"],
        "recommended_model": "Claude"
      }
    ]

Column names are forgiving: `prompt`, `text` or `prompt_text`; `model` or `recommended_model`; tags may be a list or
separated by commas/semicolons.

## Export / Backup

**Export ▾** in the top right gives you the whole library as **JSON** (complete backup, includes every field) or **CSV**.
A JSON export can be imported back in.

### Backing up the database directly

Stop the app, then copy the **`data`** folder (it contains `prompts.db`) somewhere safe.
If the app is running, copy the whole `data` folder, not just `prompts.db` (there may be `prompts.db-wal` and `prompts.db-shm` files next to it).
Automatic backups are also kept in `data/backups/`.

## Restore

1. Stop the app (Control + C).
2. Replace the `data` folder with your backed-up copy. (Or: delete `data/prompts.db*` and import a JSON export.)
3. `npm start` again.

## Removing the example prompts

Six example prompts are included so you can try things out. They show an "example" label.
Use **Remove example prompts…** at the bottom of the left sidebar. Your own prompts are never touched.

## Update the application safely

1. Make a backup first (see above).
2. Make changes (or ask Claude Code to). Your data lives in `data/` and is never overwritten by code changes.
3. `npm install && npm run build`, then `npm start`.
4. The project uses Git: `git log` shows milestones, and `git checkout <commit>` can roll the code back.
   Database structure changes are applied automatically on startup, and the old database is copied to `data/prompts.db.pre-migration-N.bak` first.

## Troubleshooting

| Problem | Fix |
|---|---|
| "address already in use" / port 3000 busy | Another copy is running. Find it with `lsof -nP -iTCP:3000 -sTCP:LISTEN`, then `kill <PID>`. |
| Page won't load | Check Terminal still shows the server running and you used `http://127.0.0.1:3000`. |
| `command not found: npm` | Node.js isn't on your path; reinstall Node LTS from nodejs.org. |
| After an update the app errors | Run `npm install` then `npm run build`, then `npm start`. |
| Copy button doesn't copy | Use `http://127.0.0.1:3000` (not a network address); browsers only allow clipboard access on localhost/https. |
| Search misses something | It matches words, related words, and small typos; very different wording may not match. Add tags to important prompts. |
| Library looks empty | You may be on a filter. Click "Clear filters". Data is in `data/prompts.db`. |

## For developers / AI agents

- Next.js (App Router) + TypeScript + Tailwind v4 + SQLite via `better-sqlite3` (plain SQL, no ORM).
- `lib/db/` connection + SQL migrations (`migrations/NNN_*.sql`, tracked with `PRAGMA user_version`) + seed.
- `lib/data/` data access, import/export, CSV.
- `lib/search/` search layer (SQLite FTS5 + BM25 weights, synonyms, typo tolerance). Swap in local embeddings here later.
- `lib/ai-launch.ts` AI destinations. `app/api/` route handlers. `components/` UI.
- Extra metadata fits in the `meta` JSON column without a migration; new columns = new migration file.
- Set `PROMPT_LIBRARY_DATA_DIR` to relocate the data folder.
