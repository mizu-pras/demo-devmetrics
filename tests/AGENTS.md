# AGENTS.md - tests/

Scope: Vitest unit tests and Playwright e2e coverage under `tests/`.

## Test layout rules
- Keep unit tests in `tests/unit/routers/` aligned to router modules (`auth`, `workspace`, `metrics`).
- Keep browser journeys in `tests/e2e/` for cross-page behavior, not router internals.
- Mirror source structure when adding new test files so ownership is obvious.

## Core test infrastructure
- `tests/setup.ts` is the Vitest bootstrap; global mocks/config should live there.
- Reuse `tests/helpers/test-utils.ts` factories for db/session/tRPC caller setup.
- Prefer helper factory extension over ad-hoc mock objects in each test file.

## Unit testing guidance (tRPC routers)
- Test procedures through router callers, not by asserting private implementation details.
- Validate success payload shape and error code behavior (`UNAUTHORIZED`, `FORBIDDEN`, etc.).
- Mock Prisma responses deterministically; avoid non-deterministic date/random behavior in assertions.
- Cover permission boundaries (not logged in, wrong workspace, valid member).

## Metrics testing guidance
- Use stable date fixtures to verify range filtering and aggregation outputs.
- Assert chart-consumer-friendly payload shapes, not only record counts.
- Include edge cases for empty datasets and mixed deployment statuses.

## E2E guidance
- `e2e/browser-test.spec.ts` should verify key flows across auth + dashboard navigation.
- Keep e2e assertions user-visible (content, navigation, interactions), not internal API stubs.
- Avoid long brittle selectors; prefer accessible roles/text where possible.

## Running and maintaining tests
- Use `npm test` for watch mode during local iteration.
- Use `npm run test:run` for single-pass verification in CI-like checks.
- Keep Vitest expectations compatible with root `vitest.config.ts` behavior.

## Change checklist for tests/
- Confirm new router behavior has corresponding unit test coverage.
- Confirm mock factories still match current Prisma and session shapes.
- Confirm e2e updates reflect actual dashboard/auth route behavior.
- Confirm tests remain deterministic across repeated runs.

## Common pitfalls to avoid
- Asserting mock-call mechanics instead of procedure outcomes.
- Duplicating factory setup logic across files.
- Writing e2e tests that rely on timing instead of observable readiness.
- Letting source changes ship without mirrored test structure updates.
