# AGENTS.md - prisma/

Scope: Prisma schema and database-model constraints for DevMetrics.

## Data model intent
- Keep entities aligned with product domain: `User`, `Workspace`, `Member`, `Repository`, `Metric`, `Deployment`, `PullRequest`.
- Preserve `Member` as the user-workspace join model with role-based authorization context.
- Keep time-series and operational data attached to `Repository` for dashboard aggregation.

## Enum and constraint rules
- Preserve role enum semantics: `OWNER`, `ADMIN`, `VIEWER`.
- Preserve metric enum coverage used by charts: `PR_COUNT`, `COMMIT_COUNT`, `REVIEW_TIME`, `BUG_COUNT`, `COVERAGE_PCT`, `DEPLOY_COUNT`.
- Preserve deployment status semantics: `SUCCESS`, `FAILURE`.
- Keep composite unique constraints that protect tenant boundaries:
  - `Member`: `[userId, workspaceId]`
  - `Repository`: `[name, workspaceId]`

## Indexing and query performance
- Maintain metric indexes used by dashboard queries:
  - `[repoId, date]`
  - `[type, date]`
- If adding high-volume tables/queries, define indexes alongside schema changes.
- Avoid index churn that is not tied to measured query needs.

## Relation integrity
- Keep `onDelete: Cascade` relations to preserve cleanup behavior across workspace/repository trees.
- When adding new relations, decide cascade behavior explicitly and document rationale in migration notes.
- Validate relation optionality against existing seed and router assumptions.

## Migration safety checklist
- Confirm schema changes are backward-compatible with current routers and seed script.
- Confirm new required fields have defaults or a safe migration path.
- Confirm unique/index changes do not invalidate existing test fixtures.
- Regenerate Prisma client after schema updates (`npm run db:generate`).

## Common pitfalls to avoid
- Introducing nullable fields where business logic assumes required values.
- Breaking tenant uniqueness by removing workspace-scoped composite uniques.
- Changing enum values without updating router logic and chart mappings.
- Adding relations without explicit delete behavior.
