"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/lib/hooks";
import { compact, dateTime, num, usd } from "@/lib/format";
import { Card, ErrorState, LoadingBlock, PageHeader, cx } from "@/components/ui";
import { Figure } from "@/components/Figure";
import { Segmented } from "@/components/Segmented";
import { SpendChart } from "@/components/SpendChart";

const LIMIT_LABELS: Record<string, string> = {
  monthly_usd: "Monthly model spend", projects: "Projects", max_lines_per_project: "Lines per project", concurrent_runs: "Concurrent runs", members: "Members",
  max_projects: "Projects", max_members: "Members", max_runs_per_month: "Runs this month", max_concurrent_runs: "Concurrent runs",
  max_usd_per_run: "Spend cap per run", monthly_usd_budget: "Monthly model spend", max_source_mb: "Source size (MB)",
};
/** The backend names limits `max_*` and consumption counters differently; this maps one to the other. */
const CONSUMED_AS: Record<string, string> = {
  max_projects: "projects", max_members: "members", max_runs_per_month: "runs_this_month",
  max_concurrent_runs: "active_runs", monthly_usd_budget: "usd_this_month",
};
const isMoney = (k: string) => k.endsWith("_usd") || k.endsWith("_usd_budget") || k.endsWith("usd_per_run");

export default function UsagePage() {
  const { workspace } = useAuth();
  const wid = workspace?.id;
  const [days, setDays] = useState(30);
  const usage = useQuery(() => api.workspaces.usage(wid!, { from: new Date(Date.now() - days * 86_400_000).toISOString() }), [wid, days], !!wid);
  const ent = useQuery(() => api.workspaces.entitlements(wid!), [wid], !!wid);

  // every day of the period, so a quiet week looks quiet
  const byDay = new Map<string, number>();
  usage.data?.runs.forEach((r) => { const d = r.at.slice(0, 10); byDay.set(d, (byDay.get(d) ?? 0) + r.usd); });

  return (
    <>
      <title>Usage and plan · Parity</title>
      <PageHeader eyebrow={workspace?.name} title="Usage and plan">What your workspace has consumed, and the limits it runs under.</PageHeader>

      <section aria-labelledby="use-h" className="mb-16">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="use-h" className="title text-2xl">Usage</h2>
          <Segmented label="Period" value={String(days)} onChange={(v) => setDays(Number(v))} options={[{ id: "7", label: "7 days" }, { id: "30", label: "30 days" }, { id: "90", label: "90 days" }]} />
        </div>
        {usage.loading && !usage.data ? <LoadingBlock label="Loading usage" rows={4} /> : usage.error ? <ErrorState error={usage.error} onRetry={usage.reload} /> : usage.data && (
          <div className={cx("transition-opacity", usage.loading && "opacity-60")}>
            <Card className="rise mb-5 grid overflow-hidden !rounded-[24px] lg:grid-cols-[300px_minmax(0,1fr)]">
              <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-7 border-b border-line p-6 sm:grid-cols-4 lg:grid-cols-2 lg:border-b-0 lg:border-r lg:p-8">
                <Figure className="col-span-2 sm:col-span-1 lg:col-span-2" k="Spend" n={usage.data.totals.usd} f={usd} />
                <Figure small className="col-span-2 sm:col-span-1 lg:col-span-2" k="Runs" n={usage.data.totals.runs} f={num} />
                <Figure small k="Input tokens" n={usage.data.totals.input_tokens} f={compact} />
                <Figure small k="Output tokens" n={usage.data.totals.output_tokens} f={compact} />
              </dl>
              <SpendChart days={days} byDay={byDay} />
            </Card>
            {usage.data.runs.length === 0 ? <p className="rounded-[18px] border border-dashed border-line-strong p-8 text-center text-muted">No runs in this period.</p> : (
              <Card className="scroll-x" tabIndex={0} role="region" aria-label="Cost per run">
                <table className="table">
                  <caption className="sr-only">Cost per run</caption>
                  <thead><tr><th scope="col" className="max-sm:hidden">When</th><th scope="col">Project</th><th scope="col" className="max-sm:hidden">Type</th><th scope="col" className="num">Tokens in / out</th><th scope="col" className="num">Cost</th></tr></thead>
                  <tbody>
                    {[...usage.data.runs].sort((a, b) => b.at.localeCompare(a.at)).map((r) => (
                      <tr key={r.run_id}><td className="max-sm:hidden">{dateTime(r.at)}</td><td className="font-semibold">{r.project_name ?? r.project_id.slice(0, 8)}<span className="block text-[13px] font-normal text-muted sm:hidden"><span className="capitalize">{r.type}</span>, {dateTime(r.at)}</span></td><td className="capitalize max-sm:hidden">{r.type}</td><td className="num">{compact(r.input_tokens)} / {compact(r.output_tokens)}</td><td className="num">{usd(r.usd)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="plan-h" className="grid gap-x-14 gap-y-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div>
          <p className="label">Current plan</p>
          <h2 id="plan-h" className="display mt-1 text-4xl capitalize">{ent.data?.plan ?? "–"}</h2>
          <p className="mt-3 text-sm text-muted">Generous limits for internal and design-partner use.</p>
          <p className="mt-6 text-sm font-semibold">Billing not enabled yet</p>
          <p className="mt-1 text-sm text-muted">There is nothing to pay and no card is stored. Usage is metered so you can see what a run costs, but no invoices are issued. When paid plans launch you will be told before any limit changes, and nothing is charged without an explicit opt-in.</p>
        </div>
        <div>
          <h3 className="title mb-2 text-xl">Limits</h3>
          {ent.loading && !ent.data ? <LoadingBlock label="Loading limits" rows={3} /> : ent.error ? <ErrorState error={ent.error} onRetry={ent.reload} /> : ent.data && (
            <ul className="divide-y divide-line">
              {Object.entries(ent.data.limits).map(([k, limit]) => {
                const used = ent.data!.consumption[CONSUMED_AS[k] ?? k] ?? 0;
                const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
                const fmt = (n: number) => (isMoney(k) ? usd(n) : num(n));
                return (
                  <li key={k} className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[190px_1fr_170px] sm:items-center">
                    <span className="text-sm font-semibold">{LIMIT_LABELS[k] ?? k.replace(/_/g, " ")}</span>
                    <div role="meter" aria-label={LIMIT_LABELS[k] ?? k} aria-valuemin={0} aria-valuemax={limit ?? undefined} aria-valuenow={used} className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className={cx("bar-in h-full origin-left rounded-full", pct > 85 ? "bg-danger" : pct > 60 ? "bg-warn" : "bg-ink")} style={{ width: `${limit ? pct : 0}%` }} />
                    </div>
                    <span className="tnum text-sm sm:text-right"><span className="font-semibold">{fmt(used)}</span> <span className="text-muted">{limit === null ? "no limit" : `of ${fmt(limit)}`}</span></span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
