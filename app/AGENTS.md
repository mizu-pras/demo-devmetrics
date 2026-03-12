# AGENTS.md - app/

Scope: Next.js App Router pages, layouts, route handlers, and providers under `app/`.

## Architecture anchors
- Keep route groups split by intent: `(auth)/` for public auth screens, `dashboard/` for authenticated product screens.
- Keep API endpoints in App Router handlers only: `api/auth/[...nextauth]/route.ts` and `api/trpc/[trpc]/route.ts`.
- Root `layout.tsx` owns global shell decisions (dark mode class, font import, html/body structure).
- `providers.tsx` is the composition point for `SessionProvider` and `TRPCProvider`; do not duplicate providers in pages.
- `dashboard/layout.tsx` is the shared dashboard frame (Sidebar + Topbar); dashboard pages should stay content-focused.

## Page implementation rules
- Use default exports for route `page.tsx` files to match existing routing conventions.
- In dashboard pages (`overview`, `velocity`, `quality`, `deployments`, `team`), always source filters from `useDateRange()` and workspace from `useWorkspaceContext()`.
- Do not create local date/workspace state that competes with global context.
- Keep page components thin: fetch/select data, pass to presentational components, avoid embedding complex chart logic here.
- Preserve route boundaries; avoid cross-importing page components between routes.

## Auth route guidance
- Auth pages are client components and should keep interactive form state local.
- Use `signIn()` from `next-auth` for login flows; avoid direct credential POSTs from UI.
- Handle success/failure in UI state, not by mutating global providers.
- Keep auth pages outside dashboard layout assumptions.

## API handler guidance
- App route handlers in `app/api/**` should only adapt HTTP requests to existing auth/tRPC layers.
- Avoid duplicating business rules from `server/trpc/routers/**` in route handlers.
- Prefer central validation in router procedures; handlers should stay minimal and predictable.

## Change checklist for app/
- Confirm new routes are placed in the correct route group.
- Confirm dashboard screens still derive date/workspace from shared hooks.
- Confirm providers are configured once in `providers.tsx` and consumed downstream.
- Confirm any API route change keeps auth + tRPC endpoints stable for existing clients.

## Common pitfalls to avoid
- Introducing a second source of truth for workspace/date filters.
- Converting dashboard pages to ad-hoc provider trees.
- Moving server business logic into page components or route handlers.
- Breaking default export pattern for App Router pages.
