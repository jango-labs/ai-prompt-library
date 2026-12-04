# AI Prompt Library

**A private, local prompt manager: keep the prompts that work, find them in seconds with forgiving search, and copy them straight into Claude, ChatGPT or Gemini — with no cloud, no account and no tracking.**

![operational: in daily use](https://img.shields.io/badge/operational-in%20daily%20use-2f6f9f) ![public release: 1.0.0 stable](https://img.shields.io/badge/public%20release-1.0.0%20stable-1f6feb) ![License: MIT](https://img.shields.io/badge/license-MIT-green) ![Smoke checks: 8 passing](https://img.shields.io/badge/smoke%20checks-8%20passing-brightgreen)

![AI Prompt Library — browse view (dark theme)](docs/screenshots/oracle-browse-1440.png)

> Screenshots show the six example prompts that ship with the app plus sample entries.

---

## Maturity

| Aspect | Assessment |
|---|---|
| **Operational maturity** | **Operational, in daily use** since October 2026. Runs continuously as a background service on the author's Mac (uninterrupted since 2026-11-12 at assessment) with scheduled backups. |
| **Public edition** | **Full application:** the same code as the author's installation, plus the fixes listed in the changelog. |
| **Public release** | **1.0.0, stable.** |
| **Supported platforms** | macOS 26 (verified; operational platform) and Linux (build and smoke tests in CI on every pull request). Windows: not verified. |
| **Validation** | 2026-12-04, fresh clone on macOS: `npm ci`, lint, type-check, production build, 8/8 smoke checks. Linux CI on every pull request. |
| **Known limits** | Single user, local only (binds to 127.0.0.1). `better-sqlite3` needs a prebuilt binary or build tools. |

Operational maturity describes the author's own installation; public release maturity describes this repository.

## Executive overview

People who use AI assistants every day build up prompts that work: a research brief, a proposal checklist, a photo-lighting description. Those prompts end up scattered across notes, chats and documents, and the good ones are hard to find again.

**AI Prompt Library** is a small, fast web app that runs on your own computer and keeps every prompt in a single SQLite file you own. It offers ranked full-text search that understands related words and small typos, categories, tags, favourites and recommended models, safe import and export, and one-click "copy and open" for the major AI assistants.

## Why I built it

I wanted a prompt manager that was private by default (nothing leaves the machine), quick to search, and simple enough to back up by copying one folder. Hosted prompt tools require an account and keep your prompts on someone else's server; plain notes files don't rank, de-duplicate or validate.

## The solution

- **One local file** (`data/prompts.db`), versioned schema migrations with automatic backups before each migration and each import.
- **Search that forgives**: SQLite FTS5 with weighted BM25 ranking, stemming, a synonym list and typo tolerance.
- **Safe import**: JSON or CSV with a preview that marks each row Ready, Likely duplicate or Invalid; all-or-nothing commit.
- **Loopback only**: the server listens on `127.0.0.1`; cross-site writes and unexpected Host headers are rejected.

## Key capabilities (implemented)

- Add, edit, duplicate, favourite and delete prompts; categories, tags, description and recommended model.
- Ranked search (⌘K), filters by category, tag, model and favourites.
- **Copy Prompt** and **Copy & open** in Claude, ChatGPT or Gemini (the app copies; you paste — it never sends prompts anywhere).
- Import from JSON/CSV with templates; export to JSON (complete backup) or CSV.
- Two themes (Oracle dark, Paper light) and a responsive layout for phones.
- Example prompts that can be removed in one step without touching your own.

## See it in action

| Edit a prompt | Import preview | Paper (light) theme | Phone |
|---|---|---|---|
| ![Edit](docs/screenshots/oracle-edit-1440.png) | ![Import](docs/screenshots/oracle-import-1440.png) | ![Paper](docs/screenshots/paper-1440.png) | ![Phone](docs/screenshots/oracle-browse-390.png) |

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>(127.0.0.1:3000)"] --> P["proxy.ts<br/>Host + same-origin checks"]
    P --> UI["Next.js App Router<br/>React UI"]
    P --> API["Route handlers<br/>app/api/*"]
    API --> D["lib/data<br/>validation · import/export · CSV"]
    API --> S["lib/search<br/>FTS5 + BM25 · synonyms · typo tolerance"]
    D & S --> DB[("SQLite (better-sqlite3)<br/>data/prompts.db<br/>migrations + backups")]
    UI -->|copy & open| EXT["Claude / ChatGPT / Gemini<br/>(new tab, user pastes)"]
```

## AI implementation

The app **does not call any AI model**. It organises prompts for use with AI assistants. Search is deterministic (full-text index, stemming, synonyms, edit-distance typo matching). The search layer is isolated in `lib/search/` so local embeddings could be added later; that is not implemented.

## Practical value

**Intended benefits**: reuse what works instead of rewriting prompts; find a prompt from a half-remembered word; keep a personal library portable and private.

**Demonstrated here**: lint, type-check and production build pass, and an end-to-end smoke test (`npm run smoke`) passes 8 of 8 checks — create, full-text search, typo tolerance on plain and stemmed words, validation, cross-site write blocking, Host header blocking and export — against a temporary data folder. No usage metrics are claimed.

## Technology stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, self-hosted Inter / Inter Tight / IBM Plex Mono |
| Data | SQLite via `better-sqlite3` (plain SQL, FTS5), versioned migrations |

## Security and privacy

See [SECURITY.md](SECURITY.md). Binds to loopback only; no accounts, no telemetry, no outbound requests; same-origin and Host checks on every write; all data in one local folder. It is a single-user app: do not expose it on a network.

## Installation and usage

**Verified:** macOS 26 with Node.js 24. **Unverified:** Linux and Windows (CI builds and smoke-tests on Ubuntu and macOS; `better-sqlite3` needs a prebuilt binary or build tools). Requires Node.js 20.9 or later.

```bash
git clone https://github.com/jango-labs/ai-prompt-library.git && cd ai-prompt-library
npm ci && npm run build
npm start          # http://127.0.0.1:3000
```

Everyday use, import/export, backup and restore: [docs/USER_GUIDE.md](docs/USER_GUIDE.md). Set `PROMPT_LIBRARY_DATA_DIR` to keep the data folder elsewhere.

## Known limitations

- Single user, single machine; no sync between devices.
- Search matches words, related words and small typos; very different wording may not match (no semantic search).
- Clipboard access requires `http://127.0.0.1` or HTTPS (browser rule).
- No automated UI test suite beyond the API smoke test.

## Roadmap

Under consideration, **not implemented**: optional local semantic search, prompt variables/templates, and version history per prompt.

## Development philosophy

I defined what the tool should be — private, fast, one-file storage, forgiving search, safe imports — and reviewed and used it. It was built through **AI-assisted development** (Anthropic's Claude Code) under my direction; the search-ranking fix in this release was found while preparing the public edition and verified with the smoke test. I did not hand-write every line, and the AI did not decide when it was good enough.

## Related projects

Part of [Jango Labs](https://github.com/jango-labs). It shares its visual language with [AI Universe](https://github.com/jango-labs/ai-universe).

## License

[MIT](LICENSE). Third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
