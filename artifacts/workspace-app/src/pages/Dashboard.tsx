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
import {
  SearchTable,
  type SortDir,
  type SortKey,
} from "@/components/dashboard/SearchTable";
import {
  TIME_RANGE_OPTIONS,
  buildTimeRange,
  dateInputToFromMs,
  dateInputToToMs,
  formatInteger,
  toDateInputValue,
  type TimeRangeId,
} from "@/lib/timeRange";

const PAGE_SIZE = 25;

type RangeMode = TimeRangeId | "custom";

export default function Dashboard() {
  const { user } = useAuthUser();
  const greetingName = user?.firstName ?? "there";

  const [rangeMode, setRangeMode] = useState<RangeMode>("24h");
  const [customFromStr, setCustomFromStr] = useState("");
  const [customToStr, setCustomToStr] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [addressFilter, setAddressFilter] = useState("");
  const [emailDraft, setEmailDraft] = useState("");
  const [addressDraft, setAddressDraft] = useState("");
  const [offset, setOffset] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("when");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // The presets are anchored to "now" at the moment we resolve them. We
  // freeze the resolved range for the lifetime of the rangeMode/custom
  // strings so refetches don't drift the window.
  const range = useMemo(() => {
    if (rangeMode === "custom") {
      const now = Date.now();
      const fromMs = dateInputToFromMs(customFromStr) ?? now - 24 * 60 * 60 * 1000;
      const toMs = dateInputToToMs(customToStr) ?? now;
      return { fromMs, toMs };
    }
    const r = buildTimeRange(rangeMode);
    return { fromMs: r.fromMs, toMs: r.toMs };
  }, [rangeMode, customFromStr, customToStr]);

  // Date input display values: when in custom mode, show what the user typed;
  // otherwise show the active preset's window so switching to custom is
  // continuous from where they were.
  const fromInputValue =
    rangeMode === "custom"
      ? customFromStr || toDateInputValue(range.fromMs)
      : toDateInputValue(range.fromMs);
  const toInputValue =
    rangeMode === "custom"
      ? customToStr || toDateInputValue(range.toMs)
      : toDateInputValue(range.toMs);

  function handleSelectChip(id: TimeRangeId) {
    setRangeMode(id);
    setCustomFromStr("");
    setCustomToStr("");
  }

  function handleCustomFrom(v: string) {
    if (rangeMode !== "custom") {
      setCustomToStr(toDateInputValue(range.toMs));
    }
    setCustomFromStr(v);
    setRangeMode("custom");
  }

  function handleCustomTo(v: string) {
    if (rangeMode !== "custom") {
      setCustomFromStr(toDateInputValue(range.fromMs));
    }
    setCustomToStr(v);
    setRangeMode("custom");
  }

  // Reset pagination whenever filters, range, or sort change.
  useEffect(() => {
    setOffset(0);
  }, [
    rangeMode,
    customFromStr,
    customToStr,
    emailFilter,
    addressFilter,
    sortKey,
    sortDir,
  ]);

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
    () => ({
      ...sharedFilters,
      limit: PAGE_SIZE,
      offset,
      sort: sortKey,
      order: sortDir,
    }),
    [sharedFilters, offset, sortKey, sortDir],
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
  function handleSortChange(nextKey: SortKey) {
    if (nextKey === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === "when" ? "desc" : "asc");
    }
  }

  const summaryError = summaryQuery.error
    ? "Couldn't load summary metrics."
    : undefined;
  const listError = listQuery.error
    ? "Couldn't load search log."
    : undefined;

  const kpis = summary?.kpis;
  const filtersApplied = Boolean(emailFilter) || Boolean(addressFilter);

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
          const active = rangeMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectChip(opt.id)}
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

        <div
          className={`flex items-center gap-2 border border-foreground bg-white px-3 py-1.5 ${
            rangeMode === "custom" ? "pm-shadow-sm" : ""
          }`}
          data-testid="custom-range"
        >
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
            Custom
          </span>
          <input
            type="date"
            aria-label="From date"
            value={fromInputValue}
            max={toInputValue || undefined}
            onChange={(e) => handleCustomFrom(e.target.value)}
            className="bg-transparent text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30 px-1"
            data-testid="input-custom-from"
          />
          <span className="text-muted-foreground text-xs">→</span>
          <input
            type="date"
            aria-label="To date"
            value={toInputValue}
            min={fromInputValue || undefined}
            onChange={(e) => handleCustomTo(e.target.value)}
            className="bg-transparent text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30 px-1"
            data-testid="input-custom-to"
          />
        </div>

        {summary?.truncated ? (
          <span className="ml-auto text-xs text-accent font-medium">
            ⚠ Range truncated at {formatInteger(summary.scannedRows)} rows
          </span>
        ) : null}
      </section>

      <FiltersBar
        emailDraft={emailDraft}
        addressDraft={addressDraft}
        onEmailDraft={setEmailDraft}
        onAddressDraft={setAddressDraft}
        onSubmit={commitFilters}
        onClear={clearFilters}
        canClear={filtersApplied}
        idPrefix="top"
        className="mt-4"
      />

      <section
        className="mt-6 grid gap-4 sm:grid-cols-3"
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
          accent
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

      <FiltersBar
        emailDraft={emailDraft}
        addressDraft={addressDraft}
        onEmailDraft={setEmailDraft}
        onAddressDraft={setAddressDraft}
        onSubmit={commitFilters}
        onClear={clearFilters}
        canClear={filtersApplied}
        idPrefix="log"
        className="mt-6"
      />

      <div className="mt-3">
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
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={handleSortChange}
        />
      </div>
    </AppShell>
  );
}

interface FiltersBarProps {
  emailDraft: string;
  addressDraft: string;
  onEmailDraft: (v: string) => void;
  onAddressDraft: (v: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onClear: () => void;
  canClear: boolean;
  idPrefix: string;
  className?: string;
}

function FiltersBar({
  emailDraft,
  addressDraft,
  onEmailDraft,
  onAddressDraft,
  onSubmit,
  onClear,
  canClear,
  idPrefix,
  className = "",
}: FiltersBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={`grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] items-end border border-foreground bg-white p-4 pm-shadow ${className}`}
      data-testid={`filters-form-${idPrefix}`}
    >
      <FilterInput
        id={`filter-email-${idPrefix}`}
        label="User email contains"
        placeholder="e.g. plotmatesbot"
        value={emailDraft}
        onChange={onEmailDraft}
      />
      <FilterInput
        id={`filter-address-${idPrefix}`}
        label="Address contains"
        placeholder="e.g. Hedingen"
        value={addressDraft}
        onChange={onAddressDraft}
      />
      <button
        type="submit"
        className="border border-foreground bg-primary text-primary-foreground px-4 py-2 text-sm font-medium pm-shadow-sm hover:opacity-95"
        data-testid={`button-apply-filters-${idPrefix}`}
      >
        Apply
      </button>
      <button
        type="button"
        onClick={onClear}
        disabled={!canClear}
        className="border border-foreground bg-white px-4 py-2 text-sm font-medium pm-shadow-sm disabled:opacity-40 hover:bg-secondary disabled:hover:bg-white"
        data-testid={`button-clear-filters-${idPrefix}`}
      >
        Clear
      </button>
    </form>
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
