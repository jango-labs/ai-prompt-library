# Contributing to AI Prompt Library

Thank you for your interest. AI Prompt Library is an independent Jango Labs project maintained by one person, so response times vary.

1. Open an issue before a large change, so we can agree on the approach first.
2. Run the checks before opening a pull request: `npm ci && npm run lint && npx tsc --noEmit && npm run build && npm run smoke`. All must pass.
3. Example and test prompts must be invented. Never commit `data/`, a real library export or imported prompt files.
4. Keep the app local-first: no accounts, analytics or calls to AI providers from the server.
5. Never commit secrets, `.env` files, personal data or database files. If you expose a key by accident, revoke it first; deleting the file is not enough.

By contributing you agree that your contribution is licensed under the repository's license (see [LICENSE](LICENSE)).
