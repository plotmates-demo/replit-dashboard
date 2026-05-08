import { useMemo } from "react";
import type { Search, SearchesPagination } from "@workspace/api-client-react";
import { formatTimestamp } from "@/lib/timeRange";

export type SortKey = "when" | "user" | "address";
export type SortDir = "asc" | "desc";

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
  sortKey: SortKey;
  sortDir: SortDir;
  onSortChange: (key: SortKey) => void;
}

function rowAddress(row: Search): string {
  return row.normalizedAddress ?? row.addressInput ?? "";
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
  sortKey,
  sortDir,
  onSortChange,
}: SearchTableProps) {
  const returned = pagination?.returned ?? rows.length;
  const hasNextPage = returned >= pageSize;
  const hasPrevPage = offset > 0;
  const pageStart = returned === 0 ? 0 : offset + 1;
  const pageEnd = offset + returned;

  // Client-side sort applies to the current page only. For cross-page sort
  // we'd need upstream sort support; this keeps the UX predictable for now.
  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      let av: string | number;
      let bv: string | number;
      if (sortKey === "when") {
        av = a.createdAtMs;
        bv = b.createdAtMs;
      } else if (sortKey === "user") {
        av = (a.userEmail ?? "").toLowerCase();
        bv = (b.userEmail ?? "").toLowerCase();
      } else {
        av = rowAddress(a).toLowerCase();
        bv = rowAddress(b).toLowerCase();
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [rows, sortKey, sortDir]);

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
          <h2 className="text-xl font-semibold mt-1">Matching searches</h2>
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
                <SortHeader
                  label="When"
                  active={sortKey === "when"}
                  dir={sortDir}
                  onClick={() => onSortChange("when")}
                />
                <SortHeader
                  label="User"
                  active={sortKey === "user"}
                  dir={sortDir}
                  onClick={() => onSortChange("user")}
                />
                <SortHeader
                  label="Address"
                  active={sortKey === "address"}
                  dir={sortDir}
                  onClick={() => onSortChange("address")}
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10">
              {sortedRows.length === 0 && !loading ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-10 text-center text-muted-foreground"
                  >
                    No searches match these filters.
                  </td>
                </tr>
              ) : (
                sortedRows.map((row) => (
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
                          className="text-left hover:underline underline-offset-2 truncate max-w-[24ch] inline-block align-middle"
                          title={`Filter to ${row.userEmail}`}
                        >
                          {row.userEmail}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 max-w-md">
                      {rowAddress(row) ? (
                        <button
                          type="button"
                          onClick={() => onSelectAddress(rowAddress(row))}
                          className="text-left hover:underline underline-offset-2 truncate max-w-full inline-block align-middle"
                          title="Filter to this address"
                        >
                          {rowAddress(row)}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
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
            onClick={() => onOffsetChange(Math.max(0, offset - pageSize))}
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

interface SortHeaderProps {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
}

function SortHeader({ label, active, dir, onClick }: SortHeaderProps) {
  return (
    <th className="px-6 py-3 font-medium">
      <button
        type="button"
        onClick={onClick}
        aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
        className={`inline-flex items-center gap-1 uppercase tracking-wider text-[11px] font-medium transition-colors ${
          active
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
        data-testid={`sort-${label.toLowerCase()}`}
      >
        <span>{label}</span>
        <span aria-hidden className="inline-block w-2 text-foreground/60">
          {active ? (dir === "asc" ? "▲" : "▼") : ""}
        </span>
      </button>
    </th>
  );
}
