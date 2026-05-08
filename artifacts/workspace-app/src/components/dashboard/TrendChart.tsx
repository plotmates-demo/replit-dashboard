import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendBin } from "@workspace/api-client-react";
import { formatBinTick, formatTimestamp } from "@/lib/timeRange";

interface TrendChartProps {
  bins: TrendBin[];
  bucketMs: number;
  loading?: boolean;
}

export function TrendChart({ bins, bucketMs, loading }: TrendChartProps) {
  const hasData = bins.length > 0 && bins.some((b) => b.count > 0);

  return (
    <section
      className="border border-foreground bg-white p-6 pm-shadow"
      data-testid="trend-chart"
    >
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
            Activity over time
          </p>
          <h2 className="text-xl font-semibold mt-1">Searches and cache hits</h2>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block w-3 h-3"
              style={{ backgroundColor: "hsl(150 24% 23%)" }}
            />
            Searches
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block w-3 h-3"
              style={{ backgroundColor: "hsl(14 56% 60%)" }}
            />
            Cache hits
          </span>
        </div>
      </div>

      <div className="h-64 -ml-2">
        {loading || !hasData ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            {loading ? "Loading…" : "No activity in this range."}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={bins} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="searchesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(150 24% 23%)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(150 24% 23%)" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="cacheGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(14 56% 60%)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(14 56% 60%)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(0 0% 11% / 0.08)" vertical={false} />
              <XAxis
                dataKey="tsMs"
                tickFormatter={(v: number) => formatBinTick(v, bucketMs)}
                stroke="hsl(0 0% 35%)"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "hsl(0 0% 11% / 0.2)" }}
                minTickGap={32}
              />
              <YAxis
                allowDecimals={false}
                stroke="hsl(0 0% 35%)"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "hsl(0 0% 11% / 0.2)" }}
                width={32}
              />
              <Tooltip
                contentStyle={{
                  background: "white",
                  border: "1px solid hsl(0 0% 11%)",
                  borderRadius: 0,
                  fontSize: 12,
                  boxShadow: "4px 4px 0 0 hsl(0 0% 11%)",
                  padding: "8px 12px",
                }}
                labelFormatter={(v) => formatTimestamp(Number(v))}
                cursor={{ stroke: "hsl(0 0% 11%)", strokeOpacity: 0.2 }}
              />
              <Area
                type="monotone"
                dataKey="count"
                name="Searches"
                stroke="hsl(150 24% 23%)"
                strokeWidth={2}
                fill="url(#searchesGradient)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="cacheHits"
                name="Cache hits"
                stroke="hsl(14 56% 60%)"
                strokeWidth={2}
                fill="url(#cacheGradient)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
