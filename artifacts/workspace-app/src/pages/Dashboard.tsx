import { useEffect, useMemo, useState } from "react";
import {
  getGetSearchesSummaryQueryKey,
  getListSearchesQueryKey,
  useGetSearchesSummary,
  useListSearches,
} from "@workspace/api-client-react";
import { useAuthUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { TrendChart } from "@/components/dashboard/TrendChart";
import { InsightsPanel } from "@/components/dashboard/InsightsPanel";
import { SearchTable } from "@/components/dashboard/SearchTable";
import {
  TIME_RANGE_OPTIONS,
  buildTimeRange,
  formatInteger,
  formatPercent,
  type TimeRangeId,
} from "@/lib/timeRange";

const PAGE_SIZE = 25;

export default function Dashboard() {
  const { user } = useAuthUser();
  const greetingName = user?.firstName ?? "there";

  const [rangeId, setRangeId] = useState<TimeRangeId>("24h");
  const [emailFilter, setEmailFilter] = useState("");
  const [addressFilter, setAddressFilter] = useState("");
  const [emailDraft, setEmailDraft] = useState("");
  const [addressDraft, setAddressDraft] = useState("");
  const [offset, setOffset] = useState(0);

  // The "yesterday" range is fixed; the others are anchored to "now". We
  // freeze "now" for the lifetime of the rangeId so refetches don't drift
  // the window. Reset on range change.
  const range = useMemo(() => buildTimeRange(rangeId), [rangeId]);

  // Reset pagination whenever filters or range change.
  useEffect(() => {
    setOffset(0);
  }, [rangeId, emailFilter, addressFilter]);

  const sharedFilters = useMemo(
    () => ({
      from: range.fromMs,
      to: range.toMs,
      ...(emailFilter ? { email: emailFilter } : {}),
      ...(addressFilter ? { address: addressFilter } : {}),
    }),
    [range, emailFilter, addressFilter],
  );

  const summaryParams = sharedFilters;
  const summaryQuery = useGetSearchesSummary(summaryParams, {
    query: {
      queryKey: getGetSearchesSummaryQueryKey(summaryParams),
      staleTime: 30_000,
    },
  });
  const summary = summaryQuery.data;

  const listParams = useMemo(
    () => ({ ...sharedFilters, limit: PAGE_SIZE, offset }),
    [sharedFilters, offset],
  );
  const listQuery = useListSearches(listParams, {
    query: {
      queryKey: getListSearchesQueryKey(listParams),
      staleTime: 15_000,
      placeholderData: (prev) => prev,
    },
  });

  function applyEmailFilter(email: string) {
    setEmailFilter(email);
    setEmailDraft(email);
  }
  function applyAddressFilter(address: string) {
    setAddressFilter(address);
    setAddressDraft(address);
  }
  function clearFilters() {
    setEmailFilter("");
    setAddressFilter("");
    setEmailDraft("");
    setAddressDraft("");
  }

  function commitFilters(e?: React.FormEvent) {
    e?.preventDefault();
    setEmailFilter(emailDraft.trim());
    setAddressFilter(addressDraft.trim());
  }

  const summaryError = summaryQuery.error
    ? "Couldn't load summary metrics."
    : undefined;
  const listError = listQuery.error
    ? "Couldn't load search log."
    : undefined;

  const kpis = summary?.kpis;
  const filtersApplied =
    Boolean(emailFilter) || Boolean(addressFilter);

  return (
    <AppShell>
      <section className="space-y-2">
        <p className="text-sm uppercase tracking-[0.2em] text-accent font-semibold">
          Workspace
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          Hi {greetingName},{" "}
          <span className="font-display text-accent text-4xl sm:text-5xl">
            here's what's happening.
          </span>
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground pt-1">
          Live search activity from PlotMates. Use the chips and filters below
          to slice the data — every chart and insight updates together.
        </p>
      </section>

      <section
        className="mt-8 flex flex-wrap items-center gap-3"
        data-testid="time-range-chips"
      >
        {TIME_RANGE_OPTIONS.map((opt) => {
          const active = opt.id === rangeId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRangeId(opt.id)}
              data-testid={`chip-${opt.id}`}
              aria-pressed={active}
              className={`text-xs font-medium uppercase tracking-wider px-3 py-2 border border-foreground transition-colors ${
                active
                  ? "bg-primary text-primary-foreground pm-shadow-sm"
                  : "bg-white hover:bg-secondary"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
        {summary?.truncated ? (
          <span className="ml-auto text-xs text-accent font-medium">
            ⚠ Range truncated at {formatInteger(summary.scannedRows)} rows
          </span>
        ) : null}
      </section>

      <form
        onSubmit={commitFilters}
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] items-end border border-foreground bg-white p-4 pm-shadow"
        data-testid="filters-form"
      >
        <FilterInput
          id="filter-email"
          label="User email contains"
          placeholder="e.g. plotmatesbot"
          value={emailDraft}
          onChange={setEmailDraft}
        />
        <FilterInput
          id="filter-address"
          label="Address contains"
          placeholder="e.g. Hedingen"
          value={addressDraft}
          onChange={setAddressDraft}
        />
        <button
          type="submit"
          className="border border-foreground bg-primary text-primary-foreground px-4 py-2 text-sm font-medium pm-shadow-sm hover:opacity-95"
          data-testid="button-apply-filters"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={clearFilters}
          disabled={!filtersApplied}
          className="border border-foreground bg-white px-4 py-2 text-sm font-medium pm-shadow-sm disabled:opacity-40 hover:bg-secondary disabled:hover:bg-white"
          data-testid="button-clear-filters"
        >
          Clear
        </button>
      </form>

      <section
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="kpi-row"
      >
        <KpiCard
          label="Unique users"
          testId="kpi-unique-users"
          loading={!kpis}
          value={kpis ? formatInteger(kpis.uniqueUsers) : "—"}
          hint={kpis ? `${formatInteger(kpis.totalSearches)} searches total` : undefined}
        />
        <KpiCard
          label="Total searches"
          testId="kpi-total-searches"
          loading={!kpis}
          value={kpis ? formatInteger(kpis.totalSearches) : "—"}
          hint={
            kpis && kpis.uniqueUsers > 0
              ? `${(kpis.totalSearches / kpis.uniqueUsers).toFixed(1)} avg per user`
              : undefined
          }
        />
        <KpiCard
          label="Unique addresses"
          testId="kpi-unique-addresses"
          loading={!kpis}
          value={kpis ? formatInteger(kpis.uniqueAddresses) : "—"}
          hint={
            kpis
              ? `${formatInteger(
                  Math.max(0, kpis.totalSearches - kpis.uniqueAddresses),
                )} repeats`
              : undefined
          }
        />
        <KpiCard
          label="Cache hit rate"
          testId="kpi-cache-hit-rate"
          accent
          loading={!kpis}
          value={kpis ? formatPercent(kpis.cacheHitRate) : "—"}
          hint={
            kpis
              ? `${formatInteger(kpis.cacheHits)} hits · ${formatInteger(
                  kpis.forceRefreshCount,
                )} force refresh`
              : undefined
          }
        />
      </section>

      {summaryError ? (
        <div
          role="alert"
          className="mt-6 border border-destructive bg-destructive/5 text-destructive px-4 py-3 text-sm"
        >
          {summaryError}
        </div>
      ) : null}

      <div className="mt-6">
        <TrendChart
          bins={summary?.bins ?? []}
          bucketMs={summary?.bucketMs ?? 60 * 60 * 1000}
          loading={!summary}
        />
      </div>

      <div className="mt-6">
        <InsightsPanel
          topUsers={summary?.topUsers ?? []}
          topAddresses={summary?.topAddresses ?? []}
          totalSearches={kpis?.totalSearches ?? 0}
          loading={!summary}
          onSelectUser={applyEmailFilter}
          onSelectAddress={applyAddressFilter}
        />
      </div>

      <div className="mt-6">
        <SearchTable
          rows={listQuery.data?.items ?? []}
          pagination={listQuery.data?.pagination}
          loading={listQuery.isLoading}
          error={listError}
          pageSize={PAGE_SIZE}
          offset={offset}
          onOffsetChange={setOffset}
          onSelectUser={applyEmailFilter}
          onSelectAddress={applyAddressFilter}
        />
      </div>
    </AppShell>
  );
}

interface FilterInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}

function FilterInput({ id, label, placeholder, value, onChange }: FilterInputProps) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
        {label}
      </span>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={200}
        className="border border-foreground bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        data-testid={`input-${id}`}
      />
    </label>
  );
}
