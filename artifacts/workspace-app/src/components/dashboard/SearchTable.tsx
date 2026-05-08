import type { Search, SearchesPagination } from "@workspace/api-client-react";
import { formatTimestamp } from "@/lib/timeRange";

interface SearchTableProps {
  rows: Search[];
  pagination?: SearchesPagination;
  loading?: boolean;
  error?: string;
  pageSize: number;
  offset: number;
  onOffsetChange: (offset: number) => void;
  onSelectUser: (email: string) => void;
  onSelectAddress: (address: string) => void;
}

export function SearchTable({
  rows,
  pagination,
  loading,
  error,
  pageSize,
  offset,
  onOffsetChange,
  onSelectUser,
  onSelectAddress,
}: SearchTableProps) {
  const returned = pagination?.returned ?? rows.length;
  const hasNextPage = returned >= pageSize;
  const hasPrevPage = offset > 0;
  const pageStart = returned === 0 ? 0 : offset + 1;
  const pageEnd = offset + returned;

  return (
    <section
      className="border border-foreground bg-white pm-shadow"
      data-testid="search-table"
    >
      <header className="flex items-center justify-between gap-3 px-6 py-4 border-b border-foreground/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
            Search log
          </p>
          <h2 className="text-xl font-semibold mt-1">Recent searches</h2>
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {loading
            ? "Loading…"
            : returned === 0
              ? "No results"
              : `${pageStart}–${pageEnd}`}
        </p>
      </header>

      {error ? (
        <div className="px-6 py-10 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground border-b border-foreground/15">
                <th className="px-6 py-3 font-medium">When</th>
                <th className="px-6 py-3 font-medium">User</th>
                <th className="px-6 py-3 font-medium">Address</th>
                <th className="px-6 py-3 font-medium">Cache</th>
                <th className="px-6 py-3 font-medium">Force</th>
                <th className="px-6 py-3 font-medium">Job</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10">
              {rows.length === 0 && !loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-muted-foreground"
                  >
                    No searches in this range.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-secondary/30 transition-colors"
                    data-testid={`search-row-${row.id}`}
                  >
                    <td className="px-6 py-3 text-muted-foreground whitespace-nowrap tabular-nums">
                      {formatTimestamp(row.createdAtMs)}
                    </td>
                    <td className="px-6 py-3">
                      {row.userEmail ? (
                        <button
                          type="button"
                          onClick={() => onSelectUser(row.userEmail!)}
                          className="text-left hover:underline underline-offset-2 truncate max-w-[18ch] inline-block align-middle"
                          title={`Filter to ${row.userEmail}`}
                        >
                          {row.userEmail}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 max-w-md">
                      {row.normalizedAddress || row.addressInput ? (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectAddress(
                              row.normalizedAddress ?? row.addressInput ?? "",
                            )
                          }
                          className="text-left hover:underline underline-offset-2 truncate max-w-full inline-block align-middle"
                          title="Filter to this address"
                        >
                          {row.normalizedAddress ?? row.addressInput}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <Pill on={row.cacheHit} onLabel="HIT" offLabel="MISS" />
                    </td>
                    <td className="px-6 py-3">
                      {row.forceRefresh ? (
                        <Pill on={true} onLabel="FORCE" offLabel="—" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-muted-foreground">
                      {row.jobId ? row.jobId.slice(0, 8) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <footer className="flex items-center justify-between gap-3 px-6 py-3 border-t border-foreground/15">
        <p className="text-xs text-muted-foreground">
          Page size {pageSize}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOffsetChange(Math.max(0, offset - pageSize))
            }
            disabled={!hasPrevPage || loading}
            className="border border-foreground bg-white px-3 py-1.5 text-xs font-medium pm-shadow-sm disabled:opacity-40 disabled:pm-shadow-sm hover:bg-secondary disabled:hover:bg-white transition-colors"
            data-testid="button-prev-page"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => onOffsetChange(offset + pageSize)}
            disabled={!hasNextPage || loading}
            className="border border-foreground bg-white px-3 py-1.5 text-xs font-medium pm-shadow-sm disabled:opacity-40 disabled:pm-shadow-sm hover:bg-secondary disabled:hover:bg-white transition-colors"
            data-testid="button-next-page"
          >
            Next →
          </button>
        </div>
      </footer>
    </section>
  );
}

function Pill({
  on,
  onLabel,
  offLabel,
}: {
  on: boolean;
  onLabel: string;
  offLabel: string;
}) {
  return (
    <span
      className={`inline-block text-[10px] font-mono font-semibold tracking-wider px-1.5 py-0.5 border ${
        on
          ? "border-primary text-primary bg-primary/5"
          : "border-foreground/20 text-muted-foreground"
      }`}
    >
      {on ? onLabel : offLabel}
    </span>
  );
}
