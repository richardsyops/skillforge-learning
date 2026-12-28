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

JavaScript Core is the active track and covers variables, control flow, functions, arrays, strings and a final mini-project. DOM Mastery and TypeScript Basics remain labelled previews until their lesson content and assessments are authored.

## Developer workbench

The Skill Path uses a responsive Bento developer-workbench layout:

- Desktop navigation is a slim icon rail with numbered keyboard shortcuts; smaller screens use the horizontal tab bar.
- The learning pipeline, active lesson workbench and learner telemetry sit in three coordinated columns on desktop.
- Lessons run inline with a staged brief, editable JavaScript, line-number gutter, sandbox output, automated verification checklist and explicit module completion.
- Progress rings, skill-readiness bars, streak and XP telemetry update from the existing browser state.
- Light/dark themes, profile snapshots, local data backup and the existing `skillforge-state-v2` storage key are retained.

The lesson and challenge runners continue to execute learner code in the isolated, opaque-origin iframe. The interface does not send submissions to a server.
