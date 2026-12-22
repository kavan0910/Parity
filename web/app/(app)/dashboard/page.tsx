"use client";
import Link from "next/link";
import { ViewTransition, useEffect } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/lib/hooks";
import { num, relTime, usd } from "@/lib/format";
import { rememberProjects } from "@/lib/projectCache";
import { EmptyState, ErrorState, LinkButton, LoadingBlock, PageHeader, Skeleton, StatusPill, at } from "@/components/ui";
import { EarlyAccess } from "@/components/EarlyAccess";
import { Figure } from "@/components/Figure";
import { MigrationJourney } from "@/components/MigrationJourney";
import { MiniSpan } from "@/components/Viaduct";

const COLS = "lg:grid-cols-[110px_minmax(0,1fr)_150px_80px_110px_110px_20px]";

export default function Dashboard() {
  const { workspace } = useAuth();
  const wid = workspace?.id;
  const projects = useQuery(() => api.projects.list(wid!, { limit: 200 }), [wid], !!wid);
  const ent = useQuery(() => api.workspaces.entitlements(wid!), [wid], !!wid);
  const canCreate = workspace?.role !== "viewer";
  useEffect(() => { if (projects.data) rememberProjects(projects.data.items); }, [projects.data]);

  const items = projects.data?.items ?? [];
  const open = items.reduce((a, p) => a + (p.open_findings ?? 0), 0);
  const mapped = items.filter((p) => (p.node_count ?? 0) > 0).length;
  return (
    <>
      <title>Migrations · Parity</title>
      <PageHeader eyebrow={workspace?.name ?? "Workspace"} title="Your migrations" actions={canCreate && <LinkButton href="/projects/new" variant="primary" transitionTypes={["forward"]}><Plus size={17} strokeWidth={2.4} aria-hidden />Migrate an app</LinkButton>}>
        Each project is one legacy app on its way to a newer version or a different stack. This app runs step 1; approval and the migration itself run in the command-line tool.
      </PageHeader>
      <EarlyAccess />

      {projects.loading && !projects.data ? <><Skeleton className="mb-10 h-72 !rounded-[24px]" /><LoadingBlock label="Loading projects" rows={3} /></> : projects.error ? (
        <ErrorState error={projects.error} onRetry={projects.reload} title="Could not load projects" />
      ) : items.length === 0 ? (
        <>
          <MigrationJourney className="mb-10" />
          <EmptyState title="No migrations yet" action={canCreate ? <LinkButton href="/projects/new" variant="primary">Connect a legacy app</LinkButton> : undefined}>
            {canCreate ? "Connect the legacy app (a git repository or an archive). Step 1 reads it and produces the map the migration is built on." : "Ask an owner or admin to create a project."}
          </EmptyState>
        </>
      ) : (
        <>
          <MigrationJourney className="rise mb-12" done={mapped > 0 ? 1 : 0} first={`${num(mapped)} of ${num(items.length)} mapped`}>
            <dl aria-label="Workspace summary" className="grid grid-cols-2 gap-x-6 gap-y-6 p-5 pb-8 sm:p-8 sm:pb-12 lg:grid-cols-4">
              <Figure k="Legacy apps" n={items.length} f={num} />
              <Figure k="Open findings" n={open} f={num} />
              <Figure k="Spend, last 30 days" n={ent.data ? ent.data.consumption.monthly_usd ?? 0 : undefined} f={usd} />
              <Figure k="Plan" text={ent.data?.plan} />
            </dl>
          </MigrationJourney>

          <div role="presentation" className={`hidden gap-5 px-5 pb-3 text-[13px] font-medium text-muted lg:grid ${COLS}`}>
            <span>Steps done</span><span>Project</span><span>Status</span><span className="text-right">Nodes</span><span className="text-right">Open findings</span><span className="text-right">Updated</span><span />
          </div>
          <ul aria-label="Projects" className="space-y-3">
            {items.map((p, i) => (
              <li key={p.id} style={at(i + 2)} className={`card lift rise group relative grid gap-x-5 gap-y-3 p-5 lg:items-center ${COLS}`}>
                <MiniSpan done={(p.node_count ?? 0) > 0 ? 1 : 0} className="w-28 lg:w-auto" />
                <div className="min-w-0">
                  <ViewTransition name={`project-${p.id}`} share="morph" default="none">
                    <h2 className="title w-fit max-w-full break-words text-lg">
                      <Link href={`/projects/${p.id}`} transitionTypes={["forward"]} className="after:absolute after:inset-0 after:rounded-[18px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent">{p.name}</Link>
                    </h2>
                  </ViewTransition>
                  <p className="mt-1 truncate font-mono text-xs text-muted" title={p.source_ref ?? undefined}>{p.source_kind === "none" ? "No source connected" : p.source_ref}</p>
                </div>
                <div><StatusPill status={p.last_run_status} /></div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 lg:contents">
                <p className="tnum text-sm lg:text-right"><span className="text-muted lg:hidden">Nodes </span>{num(p.node_count)}</p>
                <p className="tnum text-sm lg:text-right"><span className="text-muted lg:hidden">Open findings </span><span className={p.open_findings ? "font-semibold" : "text-muted"}>{num(p.open_findings)}</span></p>
                <p className="text-sm text-muted lg:text-right"><span className="lg:hidden">Updated </span>{relTime(p.updated_at ?? p.created_at)}</p>
                </div>
                <ChevronRight size={18} className="hidden text-muted transition-transform duration-300 group-hover:translate-x-1 lg:block" aria-hidden />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
