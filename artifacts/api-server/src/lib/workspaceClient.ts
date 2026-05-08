import { logger } from "./logger";

/**
 * Thin client for the upstream PlotMates workspace search API.
 *
 * The bearer token (WORKSPACE_API_TOKEN) and base URL (WORKSPACE_API_BASE_URL)
 * live exclusively on the server. Nothing here is ever shipped to the browser.
 */

export interface UpstreamSearch {
  // Upstream serializes Postgres bigint as a string; accept either.
  id: number | string;
  createdAtMs: number;
  userEmail: string | null;
  addressInput: string | null;
  normalizedAddress: string | null;
  normalizedAddressLower: string | null;
  country: string | null;
  forceRefresh: boolean;
  cacheHit: boolean;
  jobId: string | null;
}

export interface UpstreamSearchesPage {
  items: UpstreamSearch[];
  pagination: { limit: number; offset: number; returned: number };
}

export interface SearchesQuery {
  from?: number;
  to?: number;
  email?: string;
  address?: string;
  forceRefresh?: boolean;
  cacheHit?: boolean;
  limit?: number;
  offset?: number;
}

export class UpstreamError extends Error {
  status: number;
  upstreamBody: string;
  constructor(status: number, upstreamBody: string, message?: string) {
    super(message ?? `Upstream API error (${status})`);
    this.status = status;
    this.upstreamBody = upstreamBody;
  }
}

export class WorkspaceClientConfigError extends Error {}

function getConfig(): { baseUrl: string; token: string } {
  const baseUrl = process.env.WORKSPACE_API_BASE_URL;
  const token = process.env.WORKSPACE_API_TOKEN;
  if (!baseUrl) {
    throw new WorkspaceClientConfigError(
      "WORKSPACE_API_BASE_URL is not set on the API server.",
    );
  }
  if (!token) {
    throw new WorkspaceClientConfigError(
      "WORKSPACE_API_TOKEN is not set on the API server.",
    );
  }
  return { baseUrl: baseUrl.replace(/\/$/, ""), token };
}

function buildSearchesUrl(baseUrl: string, query: SearchesQuery): string {
  const url = new URL(`${baseUrl}/v1/workspace/searches`);
  const append = (k: string, v: unknown) => {
    if (v === undefined || v === null || v === "") return;
    url.searchParams.append(k, String(v));
  };
  append("from", query.from);
  append("to", query.to);
  append("email", query.email);
  append("address", query.address);
  append("forceRefresh", query.forceRefresh);
  append("cacheHit", query.cacheHit);
  append("limit", query.limit);
  append("offset", query.offset);
  return url.toString();
}

const UPSTREAM_TIMEOUT_MS = 15_000;

export async function fetchSearchesPage(
  query: SearchesQuery,
): Promise<UpstreamSearchesPage> {
  const { baseUrl, token } = getConfig();
  const url = buildSearchesUrl(baseUrl, query);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      throw new UpstreamError(res.status, text);
    }
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new UpstreamError(
        502,
        text,
        "Upstream returned non-JSON response",
      );
    }
    return json as UpstreamSearchesPage;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch all rows matching `query` in the time range, paging through the
 * upstream API internally. Honors a hard cap on rows scanned so a runaway
 * range can't lock up the server. Returns `{ items, truncated }`.
 */
export async function fetchAllSearches(
  query: Omit<SearchesQuery, "limit" | "offset">,
  maxRows: number,
): Promise<{ items: UpstreamSearch[]; truncated: boolean }> {
  const PAGE_SIZE = 100;
  const items: UpstreamSearch[] = [];
  let offset = 0;
  let truncated = false;

  while (items.length < maxRows) {
    const remaining = maxRows - items.length;
    const limit = Math.min(PAGE_SIZE, remaining);
    const page = await fetchSearchesPage({ ...query, limit, offset });
    items.push(...page.items);
    if (page.items.length < limit) {
      // Reached the end of results.
      break;
    }
    offset += page.items.length;
    if (items.length >= maxRows) {
      // We hit the cap. Probe once more so we know whether the upstream had
      // strictly more rows we left behind (-> truncated = true).
      const probe = await fetchSearchesPage({
        ...query,
        limit: 1,
        offset,
      });
      truncated = probe.items.length > 0;
      break;
    }
  }

  if (truncated) {
    logger.warn(
      { scanned: items.length, maxRows },
      "[workspace] Aggregation hit row cap; results are truncated.",
    );
  }
  return { items, truncated };
}
