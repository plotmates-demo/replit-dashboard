import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { logger } from "./logger";

/**
 * Auth & authorization for the PlotMates workspace API.
 *
 * Authentication:
 * - In production, requests must carry a valid Clerk session.
 * - In development, an explicit bypass returns a fixed mock user so the team
 *   can develop against the API without real Clerk sessions (Clerk live keys
 *   are domain-locked to *.plotmates.com).
 *
 * Authorization:
 * - Only emails in the ALLOWED_ADMINS env var (comma-separated) may use the
 *   workspace. Everyone else is treated as not-admin and the client redirects
 *   them to www.plotmates.com.
 *
 * Safety guarantees:
 * - The dev bypass is only honored when NODE_ENV !== "production".
 * - If NODE_ENV === "production" AND DEV_AUTH_BYPASS=true, the process
 *   refuses to start (see assertDevAuthSafety). This is the loud failure.
 */

export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
}

export const MOCK_DEV_USER: AuthUser = {
  id: "dev_user_johndoe",
  email: "john.doe@dev.local",
  firstName: "John",
  lastName: "Doe",
  fullName: "John Doe",
};

const NODE_ENV = process.env.NODE_ENV ?? "development";
const DEV_AUTH_BYPASS_ENV = process.env.DEV_AUTH_BYPASS === "true";

export const IS_PRODUCTION = NODE_ENV === "production";

/**
 * Whether the dev auth bypass is active for this process.
 *
 * It is on by default in any non-production environment, and can be
 * explicitly forced off by setting DEV_AUTH_BYPASS=false. It can never be
 * on in production — assertDevAuthSafety() enforces this at boot.
 */
export const IS_DEV_AUTH_BYPASS =
  !IS_PRODUCTION && process.env.DEV_AUTH_BYPASS !== "false";

/**
 * Set of allowed admin emails (lowercased), parsed from the ALLOWED_ADMINS
 * env var. A comma-separated list, e.g. "alice@plotmates.com,bob@plotmates.com".
 *
 * Parsed once at module load. Changes to the env var require a restart.
 */
const ALLOWED_ADMINS: ReadonlySet<string> = new Set(
  (process.env.ALLOWED_ADMINS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return ALLOWED_ADMINS.has(email.toLowerCase());
}

/**
 * Crash the process if anyone tries to enable the dev auth bypass in a
 * production environment. Call this once at startup, before mounting routes.
 */
export function assertDevAuthSafety(): void {
  if (IS_PRODUCTION && DEV_AUTH_BYPASS_ENV) {
    const message =
      "FATAL: DEV_AUTH_BYPASS=true is set in a production environment. " +
      "The dev auth bypass returns a fixed mock user and must never run in production. " +
      "Unset DEV_AUTH_BYPASS or set it to 'false' and redeploy.";
    logger.fatal(message);
    throw new Error(message);
  }
  if (IS_DEV_AUTH_BYPASS) {
    logger.warn(
      { mockUser: MOCK_DEV_USER },
      `[auth] DEV BYPASS ACTIVE — every request is treated as ${MOCK_DEV_USER.fullName} (${MOCK_DEV_USER.email}). This must never run in production.`,
    );
  }
  if (ALLOWED_ADMINS.size === 0) {
    logger.warn(
      "[auth] ALLOWED_ADMINS is empty — no users will be authorized to use the workspace. Set ALLOWED_ADMINS to a comma-separated list of admin emails.",
    );
  } else {
    logger.info(
      { count: ALLOWED_ADMINS.size },
      "[auth] ALLOWED_ADMINS loaded.",
    );
  }
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

/**
 * Express middleware that requires an authenticated user and attaches it to
 * `req.authUser`. Returns 401 when no session is present.
 *
 * In production this fetches the user's profile (incl. email) from Clerk so
 * downstream authorization checks have the email available.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (IS_DEV_AUTH_BYPASS) {
    req.authUser = { ...MOCK_DEV_USER };
    return next();
  }

  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const clerkUser = await clerkClient.users.getUser(userId);
    const firstName = clerkUser.firstName ?? null;
    const lastName = clerkUser.lastName ?? null;
    req.authUser = {
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
      firstName,
      lastName,
      fullName:
        clerkUser.fullName ??
        ([firstName, lastName].filter(Boolean).join(" ") || null),
    };
    next();
  } catch (err) {
    req.log?.error({ err, userId }, "Failed to load Clerk user profile");
    res.status(401).json({ error: "Unauthorized" });
  }
}

/**
 * Express middleware that requires the caller to be authenticated AND on the
 * `ALLOWED_ADMINS` allow-list. Returns 401 for unauthenticated requests and
 * 403 for authenticated-but-not-admin requests.
 *
 * This is the server-side authorization gate. The client `<AdminOnly>` gate
 * is convenience UX — every admin-only route handler must also call this so
 * a non-admin can't reach data by hitting the API directly.
 */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  await requireAuth(req, res, () => {
    const user = req.authUser;
    if (!user) {
      // requireAuth already sent the 401.
      return;
    }
    if (!isAdmin(user.email)) {
      req.log?.warn(
        { userId: user.id, email: user.email },
        "[auth] Rejected non-admin request",
      );
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  });
}
