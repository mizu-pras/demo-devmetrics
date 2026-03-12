# AGENTS.md - lib/

Scope: Shared runtime utilities for auth, db, tRPC client/provider, and workspace context.

## Module responsibilities
- `auth.config.ts`: source of truth for NextAuth provider, callbacks, and JWT session strategy.
- `auth.ts`: wraps and exports configured auth handler; keep this as thin wiring.
- `db.ts`: Prisma singleton for Next.js runtime/hot reload safety; do not create extra Prisma clients.
- `trpc.ts`: client-side tRPC configuration and links.
- `trpc-provider.tsx`: composes React Query + tRPC providers for app consumption.
- `workspace-context.tsx`: workspace selection state and default slug (`acme-engineering`).

## Auth and session rules
- Keep credentials auth behavior aligned between `auth.config.ts` and server auth router expectations.
- Preserve JWT session strategy unless a full migration plan is implemented.
- Avoid embedding UI concerns in auth utility modules.

## Database utility rules
- Reuse exported Prisma singleton from `db.ts` everywhere.
- Do not instantiate Prisma clients in components, route handlers, or tests when `db.ts` is appropriate.
- Keep environment-specific guard patterns intact to prevent client duplication in dev.

## tRPC client/provider rules
- Keep tRPC client setup centralized; avoid ad-hoc client instances in page components.
- Preserve `superjson` compatibility with server transformer expectations.
- Keep provider composition stable so session/query/trpc contexts are available in the same tree.

## Workspace context rules
- Treat `acme-engineering` as the current project default unless product requirements explicitly change it.
- Expose context APIs that are deterministic and easy to consume from dashboard pages.
- Avoid introducing alternate workspace state stores that diverge from this context.

## Change checklist for lib/
- Confirm no new Prisma instantiation paths were added.
- Confirm auth callback/session changes are compatible with existing server procedures.
- Confirm tRPC provider remains mounted where client hooks are used.
- Confirm workspace context changes do not break slug-dependent data loading.

## Common pitfalls to avoid
- Duplicating auth business logic across `lib/` and `server/trpc/routers/auth.ts`.
- Creating parallel workspace state in local hooks.
- Breaking singleton protections in `db.ts` during refactors.
- Coupling utility modules to route-specific UI behavior.
