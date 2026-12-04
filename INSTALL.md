# Installing AI Prompt Library

**Verified:** macOS 26, Node.js 24. **Unverified:** Linux, Windows. Requires Node.js 20.9+.

```bash
git clone https://github.com/jango-labs/ai-prompt-library.git && cd ai-prompt-library
npm ci
npm run build
npm start                     # http://127.0.0.1:3000 (loopback only)
```

Development server: `npm run dev`. Checks: `npm run lint && npm run typecheck && npm run smoke` (the smoke test starts its own server on port 3099 with a temporary data folder and removes it afterwards; run `npm run build` first).

`better-sqlite3` is a native module. If no prebuilt binary matches your platform, install a C/C++ toolchain (Xcode Command Line Tools on macOS, `build-essential` and Python 3 on Linux).

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PROMPT_LIBRARY_DATA_DIR` | `./data` | Where `prompts.db` and automatic backups are stored |

The port and host are set in `package.json` scripts (`127.0.0.1:3000`).

## Backup and restore

See [docs/USER_GUIDE.md](docs/USER_GUIDE.md#export--backup).

## Validated installation

- **Platforms:** macOS 26 (verified; operational platform) and Linux (build and smoke tests in CI on every pull request). Windows: not verified.
- **Last validated:** 2026-12-04, fresh clone on macOS: `npm ci`, lint, type-check, production build, 8/8 smoke checks. Linux CI on every pull request.
