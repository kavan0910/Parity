"use client";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/lib/hooks";
import { num, relTime, usd } from "@/lib/format";
import { EmptyState, ErrorState, LinkButton, LoadingBlock, PageHeader, StatusPill } from "@/components/ui";
import { MigrationJourney } from "@/components/MigrationJourney";

export default function Dashboard() {
  const { workspace } = useAuth();
  const wid = workspace?.id;
  const projects = useQuery(() => api.projects.list(wid!, { limit: 200 }), [wid], !!wid);
  const ent = useQuery(() => api.workspaces.entitlements(wid!), [wid], !!wid);
  const canCreate = workspace?.role !== "viewer";

  const items = projects.data?.items ?? [];
  const open = items.reduce((a, p) => a + (p.open_findings ?? 0), 0);
  return (
    <>
      <title>Migrations · Parity</title>
      <PageHeader eyebrow={workspace?.name ?? "Workspace"} title="Your migrations" actions={canCreate && <LinkButton href="/projects/new" variant="primary">Migrate an app</LinkButton>}>
        Each project is one legacy app you want to move to a newer version or a different stack. This app runs step 1, understanding the legacy app; approval and the migration itself run in the command-line tool.
      </PageHeader>
      <MigrationJourney compact className="mb-10" />

      {projects.loading && !projects.data ? <LoadingBlock label="Loading projects" rows={4} /> : projects.error ? (
        <ErrorState error={projects.error} onRetry={projects.reload} title="Could not load projects" />
      ) : items.length === 0 ? (
        <EmptyState title="No migrations yet" action={canCreate ? <LinkButton href="/projects/new" variant="primary">Connect a legacy app</LinkButton> : undefined}>
          {canCreate ? "Connect the legacy app (a git repository or an archive). Step 1 reads it and produces the map the migration is built on." : "Ask an owner or admin to create a project."}
        </EmptyState>
      ) : (
        <>
          <dl className="mb-10 grid grid-cols-2 border-y border-line sm:grid-cols-4">
            {[
              ["Legacy apps", num(items.length)],
              ["Open findings", num(open)],
              ["Spend, last 30 days", ent.data ? usd(ent.data.consumption.monthly_usd ?? 0) : "…"],
              ["Plan", ent.data?.plan ?? "…"],
            ].map(([k, v]) => (
              <div key={k} className="py-5 pr-4"><dt className="eyebrow">{k}</dt><dd className="display mt-1 text-3xl tnum capitalize">{v}</dd></div>
            ))}
          </dl>
          <div role="presentation" className="hidden grid-cols-[minmax(0,1fr)_150px_90px_120px_120px] gap-4 border-b border-line-strong pb-2 text-sm text-muted md:grid">
            <span>Project</span><span>Status</span><span className="text-right">Nodes</span><span className="text-right">Open findings</span><span className="text-right">Updated</span>
          </div>
          <ul aria-label="Projects" className="divide-y divide-line">
            {items.map((p) => (
              <li key={p.id} className="group relative grid gap-x-4 gap-y-1 py-4 transition-colors hover:bg-surface-2/60 md:grid-cols-[minmax(0,1fr)_150px_90px_120px_120px] md:items-center md:px-0">
                <div className="min-w-0">
                  <h2 className="break-words text-base font-medium leading-snug">
                    <Link href={`/projects/${p.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-lg">{p.name}</Link>
                  </h2>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted" title={p.source_ref ?? undefined}>
                    {p.source_kind === "none" ? "No source connected" : `${p.source_kind === "git" ? "git" : "upload"} · ${p.source_ref}`}
                  </p>
                </div>
                <div><StatusPill status={p.last_run_status} /></div>
                <p className="tnum text-sm md:text-right"><span className="text-muted md:hidden">Nodes </span>{num(p.node_count)}</p>
                <p className={`tnum text-sm md:text-right ${p.open_findings ? "text-danger" : ""}`}><span className="text-muted md:hidden">Open findings </span>{num(p.open_findings)}</p>
                <p className="text-sm text-muted md:text-right">{relTime(p.updated_at ?? p.created_at)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
