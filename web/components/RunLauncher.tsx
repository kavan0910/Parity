"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage, useDebounced, useQuery } from "@/lib/hooks";
import { num, usd } from "@/lib/format";
import type { ModelProfile, Run, RunType } from "@/lib/types";
import { Check, Play, X } from "lucide-react";
import { Choice } from "./Choice";
import { Button, Card, Field, Input, Notice, Select, Skeleton, cx } from "./ui";

const PROFILES: Array<{ id: ModelProfile; label: string; hint: string }> = [
  { id: "fast", label: "Fast", hint: "Cheapest, good for a first look" },
  { id: "balanced", label: "Balanced", hint: "Recommended for most services" },
  { id: "best", label: "Best", hint: "Highest quality, highest cost" },
];

export function RunLauncher({ projectId, disabled, hasGraph, onStarted }: { projectId: string; disabled?: string | null; hasGraph: boolean; onStarted: (r: Run) => void }) {
  const [type, setType] = useState<RunType>("analyze");
  const [profile, setProfile] = useState<ModelProfile>("balanced");
  const [incremental, setIncremental] = useState(false);
  const [budget, setBudget] = useState("1.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dp = useDebounced(profile, 150);
  const est = useQuery(() => api.projects.estimate(projectId, { model_profile: dp, incremental, type }), [projectId, dp, incremental, type], !disabled);

  const maxUsd = Number(budget);
  const budgetBad = budget.trim() !== "" && !(maxUsd > 0);
  const overBudget = !!est.data && maxUsd > 0 && est.data.usd > maxUsd;
  const canStart = !disabled && !!est.data?.allowed && !budgetBad && !busy && !est.loading;

  async function start() {
    setBusy(true);
    setError(null);
    try {
      onStarted(await api.runs.start(projectId, { type, model_profile: profile, max_usd: budget.trim() === "" ? null : maxUsd, incremental }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="grid overflow-hidden !rounded-[24px] xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-6 p-5 sm:p-7">
        <div>
          <h2 className="title text-2xl">Start a run</h2>
          <p className="mt-1 text-sm text-muted">You always see the estimate first. A budget stops the run gracefully if it is reached.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Run type" htmlFor="rtype">
            <Select id="rtype" value={type} onChange={(e) => setType(e.target.value as RunType)}>
              <option value="analyze">Analyze: read the code</option>
              <option value="verify">Verify: compare with your docs</option>
              <option value="reanalyze" disabled={!hasGraph}>Re-analyze: refresh after review</option>
            </Select>
          </Field>
          <Field label="Budget cap (USD)" htmlFor="budget" error={budgetBad ? "Enter an amount above zero, or leave empty for no cap." : null} hint="Empty means no cap beyond your plan.">
            <Input id="budget" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} aria-invalid={budgetBad} className="tnum" />
          </Field>
        </div>
        <Choice name="profile" legend="Model profile" options={PROFILES} value={profile} onChange={setProfile} className="sm:grid-cols-3" />
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={incremental} onChange={(e) => setIncremental(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]" />
          <span><span className="font-semibold">Incremental</span><span className="block text-muted">Only re-read code that changed since the last run. Unchanged code makes no model calls.</span></span>
        </label>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>

      <div className="flex flex-col justify-between gap-6 border-t border-line bg-surface-2 p-5 sm:p-7 xl:border-l xl:border-t-0" aria-live="polite">
        <div>
          <p className="text-sm font-semibold">Estimate before you start</p>
          {disabled ? <p className="mt-3 text-sm">{disabled}</p> : est.loading && !est.data ? <Skeleton className="mt-3 h-14" /> : est.error ? (
            <p className="mt-3 text-sm text-danger">Could not estimate: {est.error.message}</p>
          ) : est.data ? (
            <>
              <p key={est.data.usd} className="figure rise mt-4 text-5xl">{usd(est.data.usd)}</p>
              <p className="tnum mt-2 text-sm text-muted">{num(est.data.chunks)} chunks to read</p>
              <p className={cx("mt-4 flex items-center gap-2 text-sm font-semibold", est.data.allowed ? "text-ok" : "text-danger")}>
                {est.data.allowed ? <Check size={16} strokeWidth={2.6} aria-hidden /> : <X size={16} strokeWidth={2.6} aria-hidden />}<span>{est.data.allowed ? "Allowed on your plan" : "Not allowed"}</span>
              </p>
              {est.data.reason && <p className="mt-2 text-sm">{est.data.reason}</p>}
              {overBudget && est.data.allowed && <p className="mt-2 text-sm text-warn">Your budget cap ({usd(maxUsd)}) is below the estimate. The run will stop early and give a partial result.</p>}
            </>
          ) : null}
        </div>
        <div className="space-y-2">
          <Button variant="primary" onClick={start} disabled={!canStart} loading={busy} className="w-full">{!busy && <Play size={15} fill="currentColor" aria-hidden />}Start run</Button>
          {!canStart && !busy && est.data && !est.data.allowed && <p className="text-sm text-muted">Resolve the reason above to continue.</p>}
        </div>
      </div>
    </Card>
  );
}
