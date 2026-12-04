# Changelog

Versioning follows [Semantic Versioning](https://semver.org/).

## [1.0.0] — Stable

- First stable release. No functional changes since 1.0.0-rc.1.
- Fixed: `npm run typecheck` failed on a fresh clone (Next.js route types are generated at build time); it now runs `next typegen` first.
- Declared package version aligned with the release version.
- CI: pull-request checks run on Linux; the macOS workflow runs on demand. Grouped dependency updates; repository rulesets protect `main` and release tags.
- Clean-install validation from a fresh clone on macOS (see README → Maturity).

## [1.0.0-rc.1] — Release candidate (first public edition)

### Included
- Local prompt library with SQLite storage, migrations and automatic backups.
- FTS5/BM25 search with stemming, synonyms and typo tolerance; filters and favourites.
- JSON/CSV import with preview and duplicate detection; JSON/CSV export.
- Copy & open in Claude, ChatGPT or Gemini; Oracle (dark) and Paper (light) themes; responsive layout.

### Fixed
- Typo tolerance: near-matches are now ranked by edit distance (not alphabetically) and compared against word stems, so a misspelt word finds its intended match.

### Security
- Next.js upgraded to 16.5.0 (advisories affecting 16.0–16.4).

### Added for publication
- `npm run smoke` end-to-end smoke test, `npm run typecheck`, Node engine requirement.
- Removed private document-conversion scripts and design-pilot notes.
