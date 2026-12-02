# Security Policy

## Reporting a vulnerability

Please report privately through GitHub's **Report a vulnerability** (Security Advisories) on this repository rather than opening a public issue. Include steps to reproduce. This is an independent, volunteer-maintained project: we aim to acknowledge reports within 7 days, and there is no bounty.

## Design safeguards (as implemented)

- **Local only.** The server binds to `127.0.0.1`; a request proxy rejects unexpected Host headers (DNS-rebinding defence) and cross-origin writes.
- **No API keys, no accounts, no telemetry.** The app never calls an AI provider; "Copy & open" copies the prompt and opens the provider's site in a new tab.
- **Data** lives in a single SQLite file under `data/` (git-ignored). Imports are previewed, all-or-nothing, and preceded by an automatic backup.

## Limits of these safeguards

Automated tests, secret scanning and dependency audits reduce risk; they do not prove the software is free of vulnerabilities. This project has not had an independent security assessment. It is designed for a single owner on a trusted personal machine; do not expose it directly to the internet.

## Your responsibilities

Keep secrets out of the repository, rotate any credential you accidentally expose, keep dependencies updated, and respect the terms of every data source and AI provider you enable.
