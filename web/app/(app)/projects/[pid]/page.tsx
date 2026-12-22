"use client";
import Link from "next/link";
import { useState } from "react";
import { FileRef } from "@/components/Figure";
import { api } from "@/lib/api";
import { useQuery } from "@/lib/hooks";
import { dateTime, duration, num, usd } from "@/lib/format";
import { TERMINAL_STATUSES, type Run } from "@/lib/types";
import { BookOpenText, ChevronRight, ListChecks, Waypoints } from "lucide-react";
import { Card, EmptyState, ErrorState, LoadingBlock, StatusPill } from "@/components/ui";
import { Figure } from "@/components/Figure";
import { RunLauncher } from "@/components/RunLauncher";
import { RunPanel } from "@/components/RunPanel";
import { useProject } from "@/components/ProjectContext";
import { MigrationJourney } from "@/components/MigrationJourney";

export default function Overview() {
  const { project, reload } = useProject();
  const runs = useQuery(() => api.runs.list(project.id, { limit: 50 }), [project.id]);
  const [current, setCurrent] = useState<Run | null>(null);

  const list = runs.data?.items ?? [];
  const active = current ?? list.find((r) => !TERMINAL_STATUSES.includes(r.status)) ?? null;
  const hasGraph = (project.node_count ?? 0) > 0;
  const noSource = project.source_kind === "none";

  return (
    <>
      <title>{`${project.name} · Parity`}</title>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-10">
        <div className="min-w-0 space-y-10">
          {active ? (
            <RunPanel key={active.id} run={active} onDismiss={() => { setCurrent(null); runs.reload(); }} onFinished={() => { setCurrent(active); reload(); runs.reload(); }} />
          ) : (
            <RunLauncher projectId={project.id} hasGraph={hasGraph} disabled={noSource ? "Add a source before starting a run." : null} onStarted={(r) => { setCurrent(r); runs.reload(); reload(); }} />
          )}
          <section aria-labelledby="runs-h">
            <h2 id="runs-h" className="title mb-4 text-xl">Step 1 runs</h2>
            {runs.loading && !runs.data ? <LoadingBlock label="Loading runs" rows={3} /> : runs.error ? <ErrorState error={runs.error} onRetry={runs.reload} /> : list.length === 0 ? (
              <EmptyState title="No runs yet">Start your first analysis above. Small services finish in under a minute.</EmptyState>
            ) : (
              <Card className="scroll-x" tabIndex={0} role="region" aria-label="Runs table">
                <table className="table">
                  <caption className="sr-only">Runs for this project, newest first</caption>
                  <thead><tr><th scope="col" className="max-sm:hidden">Started</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col" className="num max-sm:hidden">Duration</th><th scope="col" className="num">Cost</th></tr></thead>
                  <tbody>
                    {[...list].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")).map((r) => (
                      <tr key={r.id}>
                        <td className="max-sm:hidden">{dateTime(r.started_at ?? r.created_at)}</td>
                        <td><span className="font-semibold capitalize">{r.type}</span> <span className="text-muted">{r.model_profile}{r.incremental ? ", incremental" : ""}</span><span className="block whitespace-nowrap text-[13px] text-muted sm:hidden">{dateTime(r.started_at ?? r.created_at)}{r.started_at ? `, ${duration(r.started_at, r.finished_at)}` : ""}</span></td>
                        <td><StatusPill status={r.status} /></td>
                        <td className="num max-sm:hidden">{r.started_at ? duration(r.started_at, r.finished_at) : "n/a"}</td>
                        <td className="num">{usd(r.cost_usd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-8" aria-label="Project summary">
          <section aria-labelledby="res-h">
            <h2 id="res-h" className="title mb-4 text-xl">Results</h2>
            {hasGraph ? (
              <>
                <dl className="grid grid-cols-2 gap-4"><Figure small k="Nodes" n={project.node_count ?? undefined} f={num} /><Figure small k="Open findings" n={project.open_findings ?? undefined} f={num} /></dl>
                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {([["document", "Read the document", BookOpenText], ["graph", "Explore the graph", Waypoints], ["findings", "Review findings", ListChecks]] as const).map(([seg, l, I]) => (
                    <li key={seg}><Link href={`/projects/${project.id}/${seg}`} transitionTypes={["forward"]} className="group flex min-h-13 items-center gap-3 text-sm font-semibold"><I size={18} className="text-muted" aria-hidden />{l}<ChevronRight size={17} className="ml-auto text-muted transition-transform duration-300 group-hover:translate-x-1" aria-hidden /></Link></li>
                  ))}
                </ul>
              </>
            ) : <p className="text-sm text-muted">Results appear here after the first successful run.</p>}
          </section>
          <section aria-labelledby="src-h">
            <h2 id="src-h" className="title mb-2 text-xl">Source</h2>
            <p className="font-mono text-[13px] [overflow-wrap:anywhere]">{noSource ? "None connected" : <FileRef value={project.source_ref ?? ""} />}</p>
            <p className="mt-1 text-sm text-muted">{project.source_kind === "git" ? "Git repository" : project.source_kind === "upload" ? "Uploaded archive" : ""}</p>
            <p className="mt-3 text-sm text-muted">Costs count towards your workspace allowance. See <Link href="/usage" className="text-ink underline underline-offset-4">usage and plan</Link>.</p>
          </section>
        </aside>
      </div>

      <section aria-labelledby="next-h" className="mt-14">
        <h2 id="next-h" className="title text-2xl">{hasGraph ? "Next: approve and migrate it" : "After the first run"}</h2>
        <p className="mb-5 mt-1 max-w-2xl text-muted">{hasGraph ? "Step 1 is done. Review the findings, then carry on in the command-line tool (Docker needed, beta)." : "Once the map exists, approve and migrate in the command-line tool (Docker needed, beta)."}</p>
        <MigrationJourney done={hasGraph ? 1 : 0} />
        <pre tabIndex={0} aria-label="Commands for steps 2 to 5" className="night mt-4 overflow-x-auto border border-line rounded-[18px] p-5 font-mono text-xs leading-6 sm:p-6"><code>{`parity approve <project>.migration --by "You"
parity target init <project>.migration --runtime 21 --framework spring-boot@3.3
parity plan <project>.migration
parity generate <project>.migration --all
parity equivalence <project>.migration --all
parity cutover <project>.migration`}</code></pre>
      </section>
    </>
  );
}
