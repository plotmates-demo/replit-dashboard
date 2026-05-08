import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import router from "./routes";
import { logger } from "./lib/logger";
import { IS_DEV_AUTH_BYPASS, assertDevAuthSafety } from "./lib/auth";

// Crash the process if DEV_AUTH_BYPASS=true is set in a production
// environment. Must run before any routes are mounted.
assertDevAuthSafety();

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Clerk session resolution is only needed when the dev auth bypass is OFF.
// Skipping it in dev avoids requiring real Clerk credentials locally.
if (!IS_DEV_AUTH_BYPASS) {
  app.use(clerkMiddleware());
}

app.use("/api", router);

export default app;
