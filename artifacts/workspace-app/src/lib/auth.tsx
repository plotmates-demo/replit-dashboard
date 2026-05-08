import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  ClerkProvider,
  Show,
  SignIn,
  SignUp,
  useClerk,
  useUser,
} from "@clerk/react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey, useGetMe } from "@workspace/api-client-react";
import { clerkAppearance, clerkLocalization } from "./clerkAppearance";

/**
 * URL signed-in users without admin access are redirected to. They reach
 * Clerk's hosted sign-in successfully but aren't on the workspace allow-list.
 */
const NOT_ALLOWED_REDIRECT_URL = "https://www.plotmates.com";

/**
 * Auth abstraction for the PlotMates workspace.
 *
 * - In production builds (`import.meta.env.DEV === false`), this is a thin
 *   wrapper around Clerk. Real Clerk sessions, real cookies, real users.
 * - In development builds, Clerk is bypassed entirely and the app behaves as
 *   if a fixed mock user ("John Doe") is signed in. This lets the team work
 *   on the UI in the Replit preview without depending on Clerk's production
 *   keys (which are locked to the plotmates.com domain).
 *
 * The bypass is implemented at module load time via `import.meta.env.DEV`,
 * which Vite hard-codes to `false` in production builds — making it
 * impossible to accidentally ship the dev bypass to production.
 *
 * Future authorization (roles, permissions) should hang off `useAuthUser`
 * and `requireAuth`-style guards at the route level.
 */

export const IS_DEV_AUTH_BYPASS = import.meta.env.DEV;

export const MOCK_DEV_USER = {
  id: "dev_user_johndoe",
  email: "john.doe@dev.local",
  firstName: "John",
  lastName: "Doe",
  fullName: "John Doe",
} as const;

export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
}

interface AuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: AuthUser | null;
}

const DevAuthContext = createContext<AuthState | null>(null);

interface AuthProviderProps {
  basePath: string;
  children: ReactNode;
}

export function AuthProvider({ basePath, children }: AuthProviderProps) {
  if (IS_DEV_AUTH_BYPASS) {
    return <DevAuthProvider>{children}</DevAuthProvider>;
  }
  return <ProdAuthProvider basePath={basePath}>{children}</ProdAuthProvider>;
}

function DevAuthProvider({ children }: { children: ReactNode }) {
  const value: AuthState = {
    isLoaded: true,
    isSignedIn: true,
    user: { ...MOCK_DEV_USER },
  };
  if (typeof window !== "undefined" && !devBannerLogged) {
    devBannerLogged = true;
    // eslint-disable-next-line no-console
    console.warn(
      `[auth] DEV BYPASS ACTIVE — signed in as ${MOCK_DEV_USER.fullName} (${MOCK_DEV_USER.email}). This must never run in production.`,
    );
  }
  return (
    <DevAuthContext.Provider value={value}>{children}</DevAuthContext.Provider>
  );
}
let devBannerLogged = false;

function ProdAuthProvider({ basePath, children }: AuthProviderProps) {
  const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
  if (!clerkPubKey) {
    throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
  }
  return (
    <ClerkRouterBridge basePath={basePath} publishableKey={clerkPubKey}>
      {children}
    </ClerkRouterBridge>
  );
}

function stripBasePath(path: string, basePath: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

function ClerkRouterBridge({
  basePath,
  publishableKey,
  children,
}: {
  basePath: string;
  publishableKey: string;
  children: ReactNode;
}) {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={clerkLocalization}
      routerPush={(to) => setLocation(stripBasePath(to, basePath))}
      routerReplace={(to) =>
        setLocation(stripBasePath(to, basePath), { replace: true })
      }
    >
      <ClerkQueryClientCacheInvalidator />
      {children}
    </ClerkProvider>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

/**
 * The authenticated user, if any. Always loaded and signed-in in dev bypass
 * mode; reflects real Clerk state in production.
 */
export function useAuthUser(): AuthState {
  if (IS_DEV_AUTH_BYPASS) {
    const ctx = useContext(DevAuthContext);
    if (!ctx) {
      throw new Error("useAuthUser must be used inside <AuthProvider>");
    }
    return ctx;
  }
  return useClerkAuthState();
}

function useClerkAuthState(): AuthState {
  const { isLoaded, isSignedIn, user } = useUser();
  return {
    isLoaded,
    isSignedIn: !!isSignedIn,
    user: user
      ? {
          id: user.id,
          email: user.primaryEmailAddress?.emailAddress ?? null,
          firstName: user.firstName ?? null,
          lastName: user.lastName ?? null,
          fullName:
            user.fullName ??
            ([user.firstName, user.lastName].filter(Boolean).join(" ") ||
              null),
        }
      : null,
  };
}

interface AuthGateProps {
  children: ReactNode;
}

export function SignedIn({ children }: AuthGateProps) {
  if (IS_DEV_AUTH_BYPASS) return <>{children}</>;
  return <Show when="signed-in">{children}</Show>;
}

export function SignedOut({ children }: AuthGateProps) {
  if (IS_DEV_AUTH_BYPASS) return null;
  return <Show when="signed-out">{children}</Show>;
}

/**
 * The Clerk-hosted sign-in widget. In dev bypass mode this renders nothing —
 * callers should redirect users away from sign-in routes instead. Kept here
 * so pages never import from `@clerk/react` directly.
 */
export function SignInWidget({
  basePath,
}: {
  basePath: string;
}) {
  if (IS_DEV_AUTH_BYPASS) return null;
  return (
    <SignIn
      routing="path"
      path={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
    />
  );
}

export function SignUpWidget({
  basePath,
}: {
  basePath: string;
}) {
  if (IS_DEV_AUTH_BYPASS) return null;
  return (
    <SignUp
      routing="path"
      path={`${basePath}/sign-up`}
      signInUrl={`${basePath}/sign-in`}
    />
  );
}

/**
 * Authorization check: is the current user on the ALLOWED_ADMINS list?
 *
 * The list lives in a server-side env var (never shipped to the browser).
 * This hook calls /api/me and returns the server's verdict. While the
 * authentication state is loading or the request is in flight, returns
 * `isLoading: true` and `isAdmin: false`.
 *
 * Only call this when the user is signed in — for signed-out users the
 * /api/me request would 401 and we skip it.
 */
export type AdminStatus = "loading" | "allowed" | "denied" | "error";

export function useIsAdmin(): { status: AdminStatus; isAdmin: boolean } {
  const { isLoaded, isSignedIn } = useAuthUser();
  const enabled = isLoaded && isSignedIn;
  const { data, isLoading, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled,
      retry: 1,
      staleTime: 60_000,
    },
  });

  let status: AdminStatus;
  if (!isLoaded || (enabled && isLoading)) {
    status = "loading";
  } else if (isError) {
    status = "error";
  } else if (data?.isAdmin === true) {
    status = "allowed";
  } else {
    status = "denied";
  }

  return { status, isAdmin: status === "allowed" };
}

/**
 * Gates content behind the admin allow-list. Renders children only when the
 * signed-in user is confirmed to be on the ALLOWED_ADMINS list.
 *
 * - "loading" → render the fallback (or the default loading screen)
 * - "allowed" → render children
 * - "denied" → hard-redirect to www.plotmates.com
 * - "error"  → render an error state (do NOT redirect — a transient /api/me
 *   failure should not bounce a real admin out of the workspace)
 *
 * Combine with <SignedIn> in the route — signed-out users should never
 * reach this gate.
 */
export function AdminOnly({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { status } = useIsAdmin();

  useEffect(() => {
    if (status === "denied" && typeof window !== "undefined") {
      window.location.replace(NOT_ALLOWED_REDIRECT_URL);
    }
  }, [status]);

  if (status === "allowed") return <>{children}</>;
  if (status === "error") return <AccessCheckErrorScreen />;
  // loading or denied (denied shows the fallback briefly while the redirect
  // lands; never the dashboard, since "allowed" is the only render-children path)
  return <>{fallback ?? <AuthLoadingScreen />}</>;
}

function AuthLoadingScreen() {
  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center">
      <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
        Checking access…
      </p>
    </div>
  );
}

function AccessCheckErrorScreen() {
  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center px-6">
      <div className="max-w-md border border-foreground bg-white p-6 pm-shadow text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.2em] text-accent font-semibold">
          Something went wrong
        </p>
        <h1 className="text-2xl font-semibold">Couldn't verify your access.</h1>
        <p className="text-muted-foreground">
          We hit an error checking your account. Please refresh to try again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 inline-flex items-center justify-center border border-foreground bg-primary text-primary-foreground px-4 py-2 font-medium pm-shadow"
        >
          Refresh
        </button>
      </div>
    </div>
  );
}

/**
 * Returns a function that signs the current user out. In dev bypass mode the
 * mock user can't actually be signed out — the function is a no-op so callers
 * don't need to special-case it.
 */
export function useSignOut(): () => Promise<void> {
  if (IS_DEV_AUTH_BYPASS) {
    return async () => {
      // eslint-disable-next-line no-console
      console.warn(
        "[auth] signOut() called in dev bypass mode — no-op. The mock user remains signed in.",
      );
    };
  }
  const { signOut } = useClerk();
  return async () => {
    await signOut();
  };
}
