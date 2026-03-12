# AGENTS.md - server/

Scope: Backend tRPC stack and seed logic under `server/`.

## tRPC structure rules
- Keep bootstrap flow intact: `trpc/index.ts` (init + transformer) -> `context.ts` -> `router.ts` composition.
- Add new feature routers under `trpc/routers/` with camelCase names ending in `Router`.
- Register routers in `trpc/router.ts` so procedures are reachable by clients.
- Keep `superjson` transformer parity between server and client.

## Procedure and auth rules
- Use `protectedProcedure` for authenticated access and preserve `UNAUTHORIZED` semantics.
- Enforce resource-level checks in procedures; workspace membership alone is not always sufficient.
- Use explicit `TRPCError` codes (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `BAD_REQUEST`).
- Keep input validation explicit and close to procedure definitions.

## Prisma error handling
- Detect unique violations with Prisma `P2002` checks.
- Existing duplication of `isUniqueConstraintError()` in auth/workspace routers is known; avoid introducing a third variant.
- When editing auth/workspace create flows, keep conflict errors deterministic for UI handling.

## Metrics and domain behavior
- `metricsRouter` is the source for overview, velocity, quality, deployments, and team dashboard datasets.
- Keep date-range filtering behavior consistent with dashboard expectations.
- Avoid returning unbounded metric data; keep payloads shaped for chart consumption.

## Seed script guidance
- `db/seed.ts` should continue producing coherent demo data: 8 members, 10 repos, 6 months of history.
- Keep relationships valid with current Prisma schema constraints and cascade behavior.
- Seed data should reflect realistic repository activity patterns for chart sanity.

## Change checklist for server/
- Confirm procedure auth and membership checks still gate access correctly.
- Confirm new errors use project-approved tRPC error codes.
- Confirm router exports and composition compile in `trpc/router.ts`.
- Confirm seed script still runs against current schema assumptions.

## Common pitfalls to avoid
- Moving business rules into `app/api` handlers instead of router procedures.
- Returning raw Prisma errors without mapped tRPC codes.
- Skipping ownership checks on workspace-scoped resources.
- Diverging server transformer/config from client `lib/trpc.ts` setup.
