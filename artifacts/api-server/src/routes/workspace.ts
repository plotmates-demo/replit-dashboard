import { Router, type IRouter, type Request, type Response } from "express";
import {
  ListSearchesQueryParams,
  ListSearchesResponse,
  GetSearchesSummaryQueryParams,
  GetSearchesSummaryResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";
import {
  UpstreamError,
  WorkspaceClientConfigError,
  fetchAllSearches,
  fetchSearchesPage,
  type SearchesQuery,
  type UpstreamSearch,
} from "../lib/workspaceClient";

const router: IRouter = Router();

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const SUMMARY_MAX_ROWS = 5_000;
const TOP_N = 5;

router.use("/workspace", requireAdmin);

router.get("/workspace/searches", async (req, res) => {
  const parsed = ListSearchesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: `Invalid query: ${parsed.error.issues[0]?.message ?? "bad params"}` });
    return;
  }
  try {
    const page = await fetchSearchesPage(parsed.data as SearchesQuery);
    const data = ListSearchesResponse.parse(page);
    res.json(data);
  } catch (err) {
    handleUpstreamError(err, req, res);
  }
});

router.get("/workspace/searches/summary", async (req, res) => {
  const parsed = GetSearchesSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: `Invalid query: ${parsed.error.issues[0]?.message ?? "bad params"}` });
    return;
  }
  const { bucketMs: bucketMsOverride, ...query } = parsed.data;

  const now = Date.now();
  const rangeFromMs = query.from ?? now - DAY_MS;
  const rangeToMs = query.to ?? now;
  const rangeSpan = Math.max(1, rangeToMs - rangeFromMs);
  const bucketMs =
    bucketMsOverride ?? (rangeSpan <= 48 * HOUR_MS ? HOUR_MS : DAY_MS);

  // Pin the upstream window to the (possibly defaulted) range so the
  // aggregation never includes rows outside the bins we render.
  const upstreamQuery = {
    ...query,
    from: rangeFromMs,
    to: rangeToMs,
  } as Omit<SearchesQuery, "limit" | "offset">;

  try {
    const { items, truncated } = await fetchAllSearches(
      upstreamQuery,
      SUMMARY_MAX_ROWS,
    );
    const summary = aggregate({
      items,
      rangeFromMs,
      rangeToMs,
      bucketMs,
      truncated,
    });
    const data = GetSearchesSummaryResponse.parse(summary);
    res.json(data);
  } catch (err) {
    handleUpstreamError(err, req, res);
  }
});

interface AggregateInput {
  items: UpstreamSearch[];
  rangeFromMs: number;
  rangeToMs: number;
  bucketMs: number;
  truncated: boolean;
}

function aggregate(input: AggregateInput) {
  const { items, rangeFromMs, rangeToMs, bucketMs, truncated } = input;

  const userCounts = new Map<string, number>();
  const addressCounts = new Map<string, number>();
  let cacheHits = 0;
  let forceRefreshCount = 0;

  // Pre-create empty buckets covering the range so the chart shows zeros.
  const binStart = Math.floor(rangeFromMs / bucketMs) * bucketMs;
  const binsByTs = new Map<
    number,
    { tsMs: number; count: number; cacheHits: number }
  >();
  for (let ts = binStart; ts <= rangeToMs; ts += bucketMs) {
    binsByTs.set(ts, { tsMs: ts, count: 0, cacheHits: 0 });
  }

  for (const item of items) {
    if (item.cacheHit) cacheHits += 1;
    if (item.forceRefresh) forceRefreshCount += 1;

    if (item.userEmail) {
      const k = item.userEmail.toLowerCase();
      userCounts.set(k, (userCounts.get(k) ?? 0) + 1);
    }
    const addr = item.normalizedAddress ?? item.addressInput;
    if (addr) {
      addressCounts.set(addr, (addressCounts.get(addr) ?? 0) + 1);
    }

    const ts = Math.floor(item.createdAtMs / bucketMs) * bucketMs;
    let bin = binsByTs.get(ts);
    if (!bin) {
      bin = { tsMs: ts, count: 0, cacheHits: 0 };
      binsByTs.set(ts, bin);
    }
    bin.count += 1;
    if (item.cacheHit) bin.cacheHits += 1;
  }

  const bins = Array.from(binsByTs.values()).sort((a, b) => a.tsMs - b.tsMs);

  const totalSearches = items.length;
  const cacheHitRate = totalSearches === 0 ? 0 : cacheHits / totalSearches;

  const topUsers = Array.from(userCounts.entries())
    .map(([email, count]) => ({ email, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_N);

  const topAddresses = Array.from(addressCounts.entries())
    .map(([address, count]) => ({ address, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_N);

  return {
    rangeFromMs,
    rangeToMs,
    bucketMs,
    kpis: {
      totalSearches,
      uniqueUsers: userCounts.size,
      uniqueAddresses: addressCounts.size,
      cacheHits,
      cacheHitRate,
      forceRefreshCount,
    },
    bins,
    topUsers,
    topAddresses,
    scannedRows: items.length,
    truncated,
  };
}

function handleUpstreamError(err: unknown, req: Request, res: Response): void {
  if (err instanceof WorkspaceClientConfigError) {
    req.log?.error({ err: err.message }, "[workspace] config error");
    res
      .status(500)
      .json({ error: "Workspace API is not configured on the server." });
    return;
  }
  if (err instanceof UpstreamError) {
    req.log?.error(
      { status: err.status, body: err.upstreamBody.slice(0, 500) },
      "[workspace] upstream error",
    );
    if (err.status === 401 || err.status === 403) {
      res.status(502).json({
        error: "Upstream rejected the workspace API token.",
      });
      return;
    }
    res
      .status(502)
      .json({ error: `Upstream error (${err.status}).` });
    return;
  }
  if ((err as { name?: string })?.name === "AbortError") {
    req.log?.error("[workspace] upstream timeout");
    res.status(504).json({ error: "Upstream request timed out." });
    return;
  }
  req.log?.error({ err }, "[workspace] unexpected error");
  res.status(500).json({ error: "Internal error." });
}

export default router;
