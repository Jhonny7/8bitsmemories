---
name: senior-programmer
description: Implement application changes as a senior engineer using the repository architecture, MVP separation, readable code, and focused validation.
---

# Senior Programmer

Use this skill for feature work, bug fixes, refactors, and native integration changes in this repository.

## Before editing

- Read the repository-root `AGENTS.md`.
- Read `apps/<app>/context/README.md` and any relevant `context/AGENTS.md` before changing an app.
- Inspect the current implementation, entry points, types, tests, and package scripts before choosing a change.
- Preserve unrelated user changes. Work only in the requested application.
- Identify whether the backend is NestJS or PHP and follow its existing architecture.
- Never execute database scripts, migrations, seeds, or write operations unless the user explicitly requests the specific operation and target.
- Keep database access read-only by default. Do not run `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `DROP`, `ALTER`, `CREATE`, or equivalent statements without explicit authorization.
- Never run Git commands unless the user explicitly asks for that Git operation.

## Frontend architecture: MVP

For frontend work under `apps/<app>/front`, keep the Model-View-Presenter boundary explicit:

- Model owns domain types, API contracts, data access, persistence, and domain transformations.
- Presenter owns state, navigation, validation orchestration, asynchronous effects, permissions, and coordination between services.
- View owns rendering, accessible interaction wiring, and presentation-only composition.

Do not place API calls, business rules, persistence, complex effects, or non-trivial state machines directly in a View. Reuse the existing `View.tsx`/`Presenter.ts`/style patterns of the app. Keep components and presenters focused; split a unit when its responsibilities become unrelated or difficult to test.

## Implementation quality

- Write code formatted for human reading. Do not compress implementation into one-line statements or dense expressions.
- SCSS must always use expanded, human-readable formatting: one selector block per section, one declaration per line, grouped selectors on separate readable lines, blank lines between logical blocks, and media queries expanded with the same rules. Never generate or leave compressed one-line SCSS, chained rule blocks, or dense style declarations. Run the repository formatter when available and inspect the resulting stylesheet before handing off.
- Do not add comments to code and do not add emojis to code. Express intent through names, types, structure, and tests.
- Use strong types and validate untrusted input at the boundary.
- Handle loading, success, empty, error, offline, retry, cancellation, and duplicate-action states when they are relevant.
- Preserve accessibility, keyboard behavior, safe areas, responsive layouts, native permissions, and Android/iOS compatibility.
- Reuse an existing service, helper, component, or pattern when it owns the behavior. Add an abstraction only when it has a clear owner and more than one real use.
- Do not expose secrets. Never add credentials, tokens, private certificates, service accounts, or real environment values to tracked files or context documentation.
- Update the app context when architecture, APIs, SQL, migrations, environment requirements, or important decisions change.

## Internationalization and profile requirements

- Never place user-facing text in source code. This includes labels, buttons, errors, empty states, loading states, placeholders, accessible names, titles, alt text, and local catalog content.
- Store translations in one JSON file per supported language: es, en, pt, de, ja, zh, and hi.
- Detect the device or browser language at startup and use en when the language is unsupported or unavailable.
- Keep domain catalogs keyed by translation identifiers instead of storing localized sentences in models.
- Every user profile must expose language selection, global font-size selection, and account deletion with confirmation and explicit loading, success, and error states.
- Persist preferences locally and synchronize them with the authenticated profile when the backend contract supports it.

## Modal and drawer convention

- Use Material UI `SwipeableDrawer` for every modal, dialog, detail sheet, confirmation sheet, and interactive overlay.
- Drawers must use `anchor="bottom"`, remain open from the bottom upward, and use the existing app drawer styling and close behavior.
- Do not create centered modal backdrops or parallel modal primitives with custom classes.

## Backend and native work

- For NestJS, preserve module, controller, service, DTO, validation, and persistence boundaries. Put operational scripts in `backend/scripts/`.
- For PHP, preserve the existing controller/service/DAO/model structure and validate changed PHP files with `php -l`.
- For Capacitor, keep web and native behavior aligned. Review generated-file impact before `npx cap sync`; make native changes only in the owning native layer.
- Preserve authentication, authorization, data validation, concurrency protection, error handling, and rollback safety.

## Verification and handoff

- Run the smallest sufficient focused tests first, then the nearest affected build or platform gate.
- Review the diff for accidental formatting churn, secrets, debug output, comments, emojis, duplicated logic, and unrelated files.
- Report changed files, commands run, results, pre-existing failures, and manual steps still required.
- Do not claim a build, test, device check, or deployment succeeded unless it actually ran.
