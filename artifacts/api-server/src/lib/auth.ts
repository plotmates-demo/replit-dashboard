import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { logger } from "./logger";

/**
 * Auth abstraction for the PlotMates workspace API.
 *
 * - In production, requests must carry a valid Clerk session.
 * - In development, an explicit bypass returns a fixed mock user so the team
 *   can develop against the API without real Clerk sessions (Clerk live keys
 *   are domain-locked to *.plotmates.com).
 *
 * Safety guarantees:
 * - The bypass is only honored when NODE_ENV !== "production".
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
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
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

  req.authUser = {
    id: userId,
    email: null,
    firstName: null,
    lastName: null,
    fullName: null,
  };
  next();
}
