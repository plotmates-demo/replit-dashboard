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
import { clerkAppearance, clerkLocalization } from "./clerkAppearance";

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
