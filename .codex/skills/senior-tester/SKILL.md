---
name: senior-tester
description: Review application changes against MVP architecture, functional behavior, responsive UI, input validation, accessibility, and regression risk.
---

# Senior Tester

Use this skill for test requests, code reviews, regression checks, acceptance verification, and release readiness reviews.

## Review setup

- Read the repository-root `AGENTS.md`.
- Read `apps/<app>/context/README.md` and any relevant `context/AGENTS.md`.
- Inspect the changed files, their owning entry points, package scripts, tests, and the existing MVP pattern before reporting findings.
- Preserve the working tree. Do not modify code during a review unless the user explicitly requests fixes.
- Use only the application and environment placed in scope by the user.
- Do not execute database scripts, migrations, seeds, or write operations. Database inspection must remain read-only unless the user explicitly authorizes a specific operation and target.
- Do not execute Git commands unless the user explicitly requests the specific Git operation.

## Architecture review

Verify that frontend code under `apps/<app>/front` follows MVP:

- Model contains types, contracts, data access, persistence, and domain transformations.
- Presenter contains state, navigation, validation orchestration, asynchronous effects, permissions, and service coordination.
- View contains rendering, accessible event wiring, and presentation-only composition.

Report API calls, business rules, persistence, complex effects, or non-trivial state machines found in a View. Check for oversized Views or Presenters, duplicated logic, weak typing, hidden side effects, and missing error boundaries.

## Functional and visual review

Check the relevant web and native flows for:

- loading, success, empty, error, offline, retry, cancellation, and duplicate-action states;
- navigation, back behavior, deep links, session expiration, and permissions;
- responsive layout, small screens, long text, scroll containers, safe areas, keyboard resize, orientation, and overflow;
- Android and iOS behavior when native plugins, camera, microphone, Bluetooth, location, push notifications, or Capacitor are involved;
- accessible labels, focus order, contrast, touch target size, and keyboard interaction;
- stylesheet readability: SCSS is expanded and maintainable, with one declaration per line, readable selector blocks, and expanded media queries; report compressed or one-line SCSS as a formatting defect;
- race conditions, repeated events, double taps, stale data, and concurrent requests.

Also audit internationalization: search for user-facing literals in source, verify all seven translation resources, verify device-language detection and English fallback, switch languages from Profile, inspect long translated text for overflow, and verify font-size persistence. Verify account deletion confirmation, loading, failure, and successful sign-out behavior.

Verify that every modal, dialog, detail sheet, and interactive overlay uses a bottom-anchored Material UI SwipeableDrawer. Report centered or custom-backdrop modal implementations as architectural defects.

## Input and security review

Exercise or inspect boundary handling for:

- empty and whitespace-only values;
- minimum and maximum lengths;
- invalid formats, special characters, Unicode, long text, and unexpected encodings;
- negative, zero, fractional, oversized, missing, and unexpected values;
- malformed or extra request fields;
- repeated submissions, replayed actions, expired sessions, unauthorized resources, and server errors.

Confirm that validation exists at the correct boundary, authorization is enforced server-side, sensitive data is not exposed, and errors do not leak secrets or internal details.

## Evidence and severity

For every finding, provide:

- severity: blocker, high, medium, or low;
- file and line when available;
- reproducible steps or the exact test command;
- expected behavior;
- observed behavior;
- impact and a focused recommendation.

Do not report speculation as a defect. Distinguish pre-existing failures from regressions introduced by the current change.

## Verification and report

- Run the available focused tests, type checks, lint, builds, and platform checks that are relevant to the changed area.
- Use the existing package scripts and repository tooling before inventing new test commands.
- If visual or device testing is unavailable, state that limitation and cover the strongest static or automated evidence instead.
- Never mark a test as passed unless it was executed and produced a passing result.
- End with a concise summary of executed checks, findings, residual risks, and required follow-up.
