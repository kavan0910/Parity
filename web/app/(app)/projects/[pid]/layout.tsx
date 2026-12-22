"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ViewTransition, useEffect } from "react";
import { ChevronLeft } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { useQuery } from "@/lib/hooks";
import { peekProject, rememberProjects } from "@/lib/projectCache";
import { EmptyState, ErrorState, LinkButton, LoadingBlock, StatusPill, cx } from "@/components/ui";
import { ProjectCtx } from "@/components/ProjectContext";
import { Marker } from "@/components/Segmented";

const TABS = [
  { seg: "", label: "Overview" },
  { seg: "/document", label: "Document" },
  { seg: "/graph", label: "Graph" },
  { seg: "/findings", label: "Findings" },
  { seg: "/settings", label: "Settings" },
];

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  const { pid } = useParams<{ pid: string }>();
  const path = usePathname();
  // seeded from the list, so the header is there at once and the name can travel from the row to the title
  const q = useQuery(() => api.projects.get(pid), [pid], true, peekProject(pid));
  const data = q.data;
  useEffect(() => { if (data) rememberProjects([data]); }, [data]);
  // keep the current tab in view on a phone
  useEffect(() => { document.querySelector("[data-tabs] [aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [path]);

  if (q.loading && !data) return <LoadingBlock label="Loading project" rows={3} />;
  if (q.error && (q.error as ApiError).status === 404) {
    return <EmptyState title="Project not found" action={<LinkButton href="/dashboard" variant="primary">Back to projects</LinkButton>}>It may have been deleted, or it belongs to another workspace.</EmptyState>;
  }
  if (q.error || !data) return <ErrorState error={q.error ?? new Error("Not found")} onRetry={q.reload} title="Could not load project" />;
  const base = `/projects/${data.id}`;
  const index = (seg: string) => TABS.findIndex((t) => t.seg === seg);
  const isOn = (seg: string) => (seg === "" ? path === base : path.startsWith(base + seg));
  const here = TABS.findIndex((t) => isOn(t.seg));
  return (
    <ProjectCtx.Provider value={{ project: data, reload: q.reload, setProject: (np) => q.setData(np) }}>
      <nav aria-label="Breadcrumb" className="mb-2">
        <Link href="/dashboard" transitionTypes={["back"]} className="group -ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ChevronLeft size={16} className="transition-transform group-hover:-translate-x-0.5" aria-hidden />All migrations</Link>
      </nav>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <ViewTransition name={`project-${data.id}`} share="morph" default="none">
          <h1 className="display w-fit min-w-0 max-w-full break-words text-[clamp(1.9rem,1.3rem+2.4vw,3.25rem)]">{data.name}</h1>
        </ViewTransition>
        <StatusPill status={data.last_run_status === "queued" ? "running" : data.last_run_status} />
      </div>
      <nav data-tabs aria-label="Project sections" className="-mx-4 mb-8 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1">
          {TABS.map((t) => {
            const active = isOn(t.seg);
            return (
              <li key={t.seg}>
                <Link href={base + t.seg} transitionTypes={[index(t.seg) > here ? "forward" : "back"]} aria-current={active ? "page" : undefined}
                  className={cx("relative flex min-h-12 items-center gap-2 px-4 text-sm font-semibold transition-colors", active ? "text-ink" : "text-muted hover:text-ink")}>
                  {t.label}
                  {t.seg === "/findings" && data.open_findings ? <span className="tnum rounded-full bg-surface-2 px-2 py-0.5 text-xs text-ink">{data.open_findings}<span className="sr-only"> open</span></span> : null}
                  {active && <Marker id="project-deck" className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-span" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {children}
    </ProjectCtx.Provider>
  );
}
