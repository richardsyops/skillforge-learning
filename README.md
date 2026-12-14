# SkillForge

SkillForge is a browser-first JavaScript learning product: six guided modules, standalone coding challenges, progress tracking and a shareable proof-of-work snapshot.

## Run locally

This is a static ES-module application. Use a local web server rather than opening index.html as a file:

```bash
npm install
npm run build
python3 -m http.server 8080 -d dist
```

Open http://localhost:8080.

## Quality commands

- `npm run lint` — run ESLint's recommended correctness rules against the browser modules.
- `npm run typecheck` — confirms TypeScript is not applicable; this project intentionally remains vanilla JavaScript.
- `npm test` — Node's built-in test runner checks progression, XP, achievements and persistence.
- `npm run test:e2e` — Playwright browser tests for module and challenge assessments, navigation, theme and persistence.
- `npm run build` — creates a deployable `dist/` folder.
- `npm run check` — lint, type applicability check, unit tests and production build.

## Assessment safety

Learner submissions run in a separate opaque-origin iframe with a restrictive Content Security Policy, no network connections, and a hard timeout. The parent application receives only test results through postMessage. Do not move arbitrary learner code to the application server. This browser-only MVP is not a hardened multi-tenant assessment service; production grading should use an isolated execution service with resource limits and server-held test cases.

## Data and sharing

Progress, attempts, streak, achievements and theme are stored in localStorage. The public profile is a read-only encoded snapshot and is not an identity-verified credential. There is no account system, cloud sync or server-side validation.

## Scope

JavaScript Core is the active track. DOM Mastery and TypeScript Basics are labelled previews until their lesson content and assessments are authored.
