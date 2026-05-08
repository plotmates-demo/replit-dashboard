import type { TopUser, TopAddress } from "@workspace/api-client-react";
import { formatInteger } from "@/lib/timeRange";

interface InsightsPanelProps {
  topUsers: TopUser[];
  topAddresses: TopAddress[];
  totalSearches: number;
  loading?: boolean;
  onSelectUser: (email: string) => void;
  onSelectAddress: (address: string) => void;
}

export function InsightsPanel({
  topUsers,
  topAddresses,
  totalSearches,
  loading,
  onSelectUser,
  onSelectAddress,
}: InsightsPanelProps) {
  return (
    <section className="grid gap-6 lg:grid-cols-2" data-testid="insights">
      <RankingCard
        title="Most active users"
        eyebrow="Top users"
        emptyLabel={loading ? "Loading…" : "No users in this range."}
        rows={topUsers.map((u) => ({
          key: u.email,
          primary: u.email,
          count: u.count,
          totalSearches,
          onClick: () => onSelectUser(u.email),
          testId: `top-user-${u.email}`,
        }))}
      />
      <RankingCard
        title="Most searched addresses"
        eyebrow="Top addresses"
        emptyLabel={loading ? "Loading…" : "No addresses in this range."}
        rows={topAddresses.map((a) => ({
          key: a.address,
          primary: a.address,
          count: a.count,
          totalSearches,
          onClick: () => onSelectAddress(a.address),
          testId: `top-address-${a.address.slice(0, 24)}`,
        }))}
      />
    </section>
  );
}

interface RankingRow {
  key: string;
  primary: string;
  count: number;
  totalSearches: number;
  onClick: () => void;
  testId?: string;
}

interface RankingCardProps {
  title: string;
  eyebrow: string;
  emptyLabel: string;
  rows: RankingRow[];
}

function RankingCard({ title, eyebrow, emptyLabel, rows }: RankingCardProps) {
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0);

  return (
    <article className="border border-foreground bg-white p-6 pm-shadow flex flex-col">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
        {eyebrow}
      </p>
      <h2 className="text-xl font-semibold mt-1 mb-4">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-foreground/10">
          {rows.map((r, idx) => {
            const widthPct = max === 0 ? 0 : (r.count / max) * 100;
            const sharePct =
              r.totalSearches === 0
                ? 0
                : (r.count / r.totalSearches) * 100;
            return (
              <li key={r.key} className="py-2.5">
                <button
                  type="button"
                  onClick={r.onClick}
                  data-testid={r.testId}
                  className="group w-full text-left flex items-center gap-3 hover:bg-secondary/40 -mx-2 px-2 py-1 transition-colors"
                  title="Filter dashboard to this entry"
                >
                  <span className="text-xs font-mono text-muted-foreground w-5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block truncate text-sm font-medium group-hover:underline underline-offset-2">
                      {r.primary}
                    </span>
                    <span className="mt-1 block h-1 bg-foreground/5 overflow-hidden">
                      <span
                        className="block h-full bg-primary"
                        style={{ width: `${widthPct}%` }}
                      />
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-semibold tabular-nums">
                      {formatInteger(r.count)}
                    </span>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      {sharePct.toFixed(0)}%
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
