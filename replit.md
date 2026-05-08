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
  - `src/App.tsx` — Clerk provider + router
  - `src/pages/` — route components (Landing, Dashboard, SignInPage, SignUpPage, NotFound)
  - `src/components/` — shared UI (Logo, AppShell)
  - `src/lib/clerkAppearance.ts` — Clerk theming, mirrors plotmates.com look
  - `src/lib/queryClient.ts` — TanStack Query client
  - `src/index.css` — design tokens (PlotMates palette, Inter + Caveat)
  - `public/favicon.svg` — PlotMates favicon
- `artifacts/api-server/` — Express API
  - `src/app.ts` — middleware chain, mounts Clerk middleware + Clerk proxy
  - `src/middlewares/clerkProxyMiddleware.ts` — Clerk proxy (production only)
  - `src/routes/` — API route handlers
- `lib/api-spec/openapi.yaml` — single source of truth for API contracts
- `lib/db/src/schema/` — Drizzle schema (empty for now)

## Architecture decisions

- **Clerk is the auth system**, provisioned and managed by Replit. The same Clerk tenant is used by both this workspace app and the public site.
- **Auth gating happens in the router**: `/` shows the public landing → sign-in for signed-out users, and redirects to `/dashboard` for signed-in users. `/dashboard` is the protected placeholder; signed-out users are redirected back to `/`. This pattern is the seed for any future protected admin routes.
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

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for Clerk setup and customization
