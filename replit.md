# PlotMates Workspace

Internal workspace / admin app for the PlotMates team — a private companion to the public site at www.plotmates.com.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/workspace-app run dev` — run the workspace web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React 19 + Vite + Tailwind v4 + wouter
- Auth: Replit-managed Clerk (`@clerk/react`, `@clerk/express`)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (not yet used)
- API codegen: Orval from OpenAPI spec

## Where things live

- `artifacts/workspace-app/` — the workspace web app
  - `src/App.tsx` — AuthProvider + router
  - `src/pages/` — route components (Landing, Dashboard, SignInPage, SignUpPage, NotFound)
  - `src/components/` — shared UI (Logo, AppShell)
  - `src/lib/auth.tsx` — auth abstraction (Clerk in prod, mock user in dev). Exports `AuthProvider`, `SignedIn`, `SignedOut`, `useAuthUser`, `useSignOut`, `IS_DEV_AUTH_BYPASS`, `MOCK_DEV_USER`. Always import from here — never from `@clerk/react` directly.
  - `src/lib/clerkAppearance.ts` — Clerk theming, mirrors plotmates.com look
  - `src/lib/queryClient.ts` — TanStack Query client
  - `src/index.css` — design tokens (PlotMates palette, Inter + Caveat)
  - `public/favicon.svg` — PlotMates favicon
- `artifacts/api-server/` — Express API
  - `src/app.ts` — middleware chain. Calls `assertDevAuthSafety()` at boot; mounts Clerk middleware only when the dev bypass is OFF.
  - `src/lib/auth.ts` — server auth abstraction. Exports `requireAuth` middleware, `MOCK_DEV_USER`, `IS_DEV_AUTH_BYPASS`, `assertDevAuthSafety`. Use `req.authUser` in handlers.
  - `src/routes/` — API route handlers
- `lib/api-spec/openapi.yaml` — single source of truth for API contracts
- `lib/db/src/schema/` — Drizzle schema (empty for now)

## Architecture decisions

- **Clerk is the auth system in production**, using the user's external Clerk tenant (live keys, locked to the `plotmates.com` domain). The same Clerk tenant is shared with the public site.
- **Dev auth bypass**: in any non-production environment the app substitutes a fixed mock user (`John Doe / john.doe@dev.local`) so the team can develop in the Replit preview without depending on Clerk's domain-locked live keys. The bypass is concentrated in two files — `artifacts/workspace-app/src/lib/auth.tsx` (client) and `artifacts/api-server/src/lib/auth.ts` (server) — and is fail-loud: the API server crashes at boot if `DEV_AUTH_BYPASS=true` is set with `NODE_ENV=production`. On the client, Vite hard-codes `import.meta.env.DEV` to `false` in production builds, so the bypass code is impossible to ship to prod. To opt out of the bypass in dev (e.g. to test against a real Clerk dev tenant), set `DEV_AUTH_BYPASS=false` and provide test Clerk keys.
- **Auth gating happens in the router**: `/` shows the public landing → sign-in for signed-out users, and redirects to `/dashboard` for signed-in users. `/dashboard` is the protected placeholder; signed-out users are redirected back to `/`. This pattern is the seed for any future protected admin routes. Components import from `@/lib/auth` (`SignedIn`, `SignedOut`, `useAuthUser`, `useSignOut`) — never from `@clerk/react` directly — so the same gates work in dev bypass and prod.
- **Design language mirrors www.plotmates.com**: cream `#FAF9F5` background, forest green `#2D4A3E` primary, terracotta `#D4785E` accent, Inter for body, Caveat for the playful display accent, square corners (`--radius: 0px`), and a 4px brutalist offset shadow (`.pm-shadow`).
- **Tailwind v4 with `@layer theme, base, clerk, components, utilities`** so `@clerk/themes/shadcn` styling sits in its own layer.
- **Frontend is at `/`** so the dev URL lands on the workspace landing page directly.

## Product

A minimal foundation for the PlotMates internal workspace:
- Public landing page with a sign-in CTA for the team.
- Clerk-powered sign-in and sign-up flows, themed to match plotmates.com.
- A protected `/dashboard` with a welcome message and placeholder cards for future admin areas (Waitlist, Projects, Community).

Future admin features should be added as new protected routes following the same `<Show when="signed-in">` / redirect pattern in `src/App.tsx`.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Clerk routes must use `path="/sign-in/*?"` (optional wildcard) so multi-step / OAuth callbacks resolve.
- `<SignIn>` / `<SignUp>` `path` props must include the base path prefix because Clerk reads `window.location.pathname` directly.
- `tailwindcss({ optimize: false })` in `vite.config.ts` is required for Clerk theme layers to survive prod builds.
- Don't override the Clerk primary button background in `elements.formButtonPrimary` — let `variables.colorPrimary` drive it. Conflicting `bg-*` utilities can render the button text invisible.
- The Clerk **live** keys are locked to the `plotmates.com` domain — the Replit dev preview will reject them with a 400. That's why the dev auth bypass exists. Don't try to "fix" this by switching to test keys without also disabling the bypass.
- Never import from `@clerk/react` outside `src/lib/auth.tsx` — doing so will mount Clerk in dev mode, which loads the JS but can't authenticate, and bypasses the mock user.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for Clerk setup and customization
