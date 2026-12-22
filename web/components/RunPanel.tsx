"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { api } from "@/lib/api";
import { emptyRunLive, overallPercent, reduceRunEvent } from "@/lib/runState";
import { TERMINAL_STATUSES, type Run, type RunEvent } from "@/lib/types";
import { errorMessage } from "@/lib/hooks";
import { duration, usd } from "@/lib/format";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { Button, Card, Notice, StatusPill, cx } from "./ui";
import { SPRING } from "./Segmented";
import { ViaductScene } from "./Viaduct";
import { useToast } from "./Toast";

/**
 * Live view of one run: subscribes to the SSE stream and mirrors progress, spend and log. The legacy app starts hidden in
 * fog; the surveyor crosses the deck as stages finish and the fog lifts behind it. On success the first bay is built.
 */
export function RunPanel({ run, onFinished, onDismiss }: { run: Run; onFinished: (status: string) => void; onDismiss?: () => void }) {
  const [live, dispatch] = useReducer(reduceRunEvent, undefined, emptyRunLive);
  const [conn, setConn] = useState<"connecting" | "open" | "lost">("connecting");
  const [cancelling, setCancelling] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const done = useRef(onFinished);
  const toast = useToast();
  useEffect(() => { done.current = onFinished; });

  useEffect(() => {
    const ctl = new AbortController();
    let finished = false;
    const onEvent = (e: RunEvent) => {
      dispatch(e);
      if (e.type === "status" && TERMINAL_STATUSES.includes(e.status) && !finished) {
        finished = true;
        done.current(e.status);
      }
    };
    const connect = async () => {
      for (let attempt = 0; attempt < 5 && !ctl.signal.aborted && !finished; attempt++) {
        try {
          setConn("open");
          await api.runs.stream(run.id, onEvent, ctl.signal);
          if (finished || ctl.signal.aborted) return;
        } catch {
          if (ctl.signal.aborted) return;
        }
        setConn("lost");
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
      // Fall back to a single status read so the panel never hangs on a dead stream.
      if (!finished && !ctl.signal.aborted) {
        const r = await api.runs.get(run.id).catch(() => null);
        if (r && TERMINAL_STATUSES.includes(r.status)) onEvent({ type: "status", status: r.status, error: r.error });
      }
    };
    void connect();
    return () => ctl.abort();
  }, [run.id]);

  const status = live.status ?? run.status;
  const active = !TERMINAL_STATUSES.includes(status);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  const pct = status === "succeeded" ? 100 : overallPercent(live);
  const cost = Math.max(live.cost, run.cost_usd);

  async function cancel() {
    setCancelling(true);
    try { await api.runs.cancel(run.id); toast("Cancelling the run"); } catch (e) { toast(errorMessage(e), "error"); setCancelling(false); }
  }

  const ok = status === "succeeded";
  return (
    <Card className="rise overflow-hidden !rounded-[24px]" aria-label="Run progress">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><h2 className="title text-xl">{active ? "Run in progress" : "Latest run"}</h2><StatusPill status={status} /></div>
        {active ? <Button onClick={cancel} loading={cancelling}>Cancel run</Button> : onDismiss && <Button variant="primary" onClick={onDismiss}>Start another run</Button>}
      </div>
      <div role="progressbar" aria-label="Overall progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <ViaductScene className="!rounded-none !border-x-0" states={[ok ? "new" : "old", "old", "old", "old", "old"]} clear={ok ? 1.25 : pct / 100} rider={ok ? undefined : pct / 100}>
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 p-5 pb-10 sm:px-6 sm:pb-14">
            <p><span className="figure block text-[clamp(3rem,2rem+4vw,5.5rem)]">{Math.round(pct)}%</span><span className="mt-2 block text-sm font-medium">{active ? "of the legacy app read" : ok ? "The legacy app is mapped" : "Stopped here"}</span></p>
          </div>
        </ViaductScene>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-line border-b border-line text-sm">
        {[
          ["Spend", <span key="s">{usd(cost, 4)}{run.max_usd ? <span className="block text-xs text-muted sm:inline sm:text-sm"> of {usd(run.max_usd, 2)}</span> : null}</span>],
          ["Elapsed", duration(run.started_at ?? run.created_at, active ? new Date(now).toISOString() : run.finished_at)],
          ["Stream", active ? (conn === "lost" ? "Reconnecting" : "Live") : "Closed"],
        ].map(([k, v]) => <div key={k as string} className="px-4 py-4 sm:px-6"><dt className="label">{k}</dt><dd className="tnum mt-1 text-base font-semibold">{v}</dd></div>)}
      </dl>
      <ul className="space-y-1 p-5 sm:p-6" aria-label="Stages">
        {live.stageOrder.length === 0 && active && <li className="text-sm text-muted">Waiting for the worker to pick this up.</li>}
        <AnimatePresence initial={false}>
          {live.stageOrder.map((k) => {
            const s = live.stages[k]!, complete = s.done >= s.total;
            return (
              <motion.li key={k} layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="flex min-h-9 items-center gap-3 text-sm">
                <span className={cx("grid size-5 shrink-0 place-items-center rounded-full transition-colors duration-300", complete ? "bg-ok text-bg" : "border-2 border-span")} aria-hidden="true">
                  {complete && <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={SPRING}><Check size={12} strokeWidth={3.2} /></motion.span>}
                </span>
                <span className="w-20 font-semibold capitalize">{k}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><span className={cx("block h-full origin-left rounded-full transition-[transform,background-color] duration-500 ease-[var(--ease)]", complete ? "bg-ok" : "bg-span")} style={{ transform: `scaleX(${s.done / Math.max(1, s.total)})` }} /></span>
                <span className="tnum w-12 text-right text-muted">{s.done}/{s.total}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {live.error && <div className="px-5 pb-5 sm:px-6"><Notice tone={status === "stopped_budget" ? "warn" : "danger"}>{live.error}</Notice></div>}
      {live.logs.length > 0 && (
        <details className="group border-t border-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-5 text-sm font-semibold hover:bg-surface-2 sm:px-6"><ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden />Log ({live.logs.length})</summary>
          <ol tabIndex={0} aria-label="Log lines" className="max-h-56 overflow-auto bg-surface-2 px-5 py-3 font-mono text-xs leading-6 sm:px-6">
            {live.logs.map((l, i) => <li key={i}><span className="text-muted">{l.level}</span> {l.message}</li>)}
          </ol>
        </details>
      )}
    </Card>
  );
}
