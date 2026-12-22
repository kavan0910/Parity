"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useDebounced, useQuery } from "@/lib/hooks";
import { useGraphList } from "@/lib/useGraphList";
import { induced, neighbourhood, topByDegree } from "@/lib/graphFilter";
import { MAX_GRAPH_NODES } from "@/lib/graphLayout";
import { evidenceRef, num, typeLabel } from "@/lib/format";
import { ArrowUpRight, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ConfidenceMeter, EmptyState, ErrorState, Input, LinkButton, LoadingBlock, Select, TypeGlyph, TypeTag, cx } from "./ui";
import { SPRING, Segmented } from "./Segmented";
import { VirtualList } from "./VirtualList";
import { GraphCanvas } from "./GraphCanvas";
import { NodeDetail } from "./NodeDetail";
import { GraphDiffView } from "./GraphDiffView";
import { useProject } from "./ProjectContext";
import type { GraphNode } from "@/lib/types";

const TYPES = ["component", "endpoint", "data_entity", "business_rule", "external_dependency", "config"];
type Tab = "detail" | "graph" | "versions";

export function GraphExplorer() {
  const { project } = useProject();
  const router = useRouter();
  const params = useSearchParams();
  const selected = params.get("node");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [version, setVersion] = useState<number | undefined>(undefined);
  const [tab, setTab] = useState<Tab>(selected ? "detail" : "graph");
  const [focusMode, setFocusMode] = useState(true);
  const dq = useDebounced(q, 250);

  const versions = useQuery(() => api.graph.versions(project.id), [project.id]);
  const findings = useQuery(() => api.review.findings(project.id), [project.id]);
  const list = useGraphList(project.id, { version, type: type || undefined, q: dq.trim() || undefined });

  const select = (id: string) => {
    router.replace(`/projects/${project.id}/graph?node=${encodeURIComponent(id)}`, { scroll: false });
    setTab((t) => (t === "graph" ? "graph" : "detail"));
  };
  const clear = () => router.replace(`/projects/${project.id}/graph`, { scroll: false });
  const picked = selected ? list.nodes.find((n) => n.id === selected) : undefined;

  const view = useMemo(() => {
    const base = { nodes: list.nodes, edges: list.edges };
    if (focusMode && selected && list.nodes.some((n) => n.id === selected)) return { ...neighbourhood(base.nodes, base.edges, selected, 2, 150), capped: false, focused: true };
    const top = topByDegree(base.nodes, base.edges, MAX_GRAPH_NODES);
    return { ...induced(top, base.edges), capped: base.nodes.length > MAX_GRAPH_NODES, focused: false };
  }, [list.nodes, list.edges, focusMode, selected]);

  if (!versions.loading && versions.data && versions.data.items.length === 0 && !list.loading && list.total === 0 && !q && !type) {
    return <EmptyState title="No graph yet" action={<LinkButton href={`/projects/${project.id}`} variant="primary">Go to runs</LinkButton>}>The knowledge graph is built by the first successful analysis run.</EmptyState>;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
      <title>{`Graph · ${project.name} · Parity`}</title>
      <section aria-label="Node list" className="order-2 min-w-0 lg:order-1">
        <div className="space-y-3">
          <div className="relative">
            <label htmlFor="gq" className="sr-only">Search nodes</label>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-muted" aria-hidden />
            <Input id="gq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, id, file or behaviour" autoComplete="off" className="!pl-10" />
          </div>
          <div role="group" aria-label="Filter by type" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {[["", "All"], ...TYPES.map((t) => [t, typeLabel(t)])].map(([t, l]) => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t!)}
                className={cx("press inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold", type === t ? "border-ink bg-ink text-bg" : "border-line-strong bg-surface hover:bg-surface-2")}>
                {t && (type === t ? <span className="brightness-0 invert dark:invert-0"><TypeGlyph type={t} size={11} /></span> : <TypeGlyph type={t} size={11} />)}<span className="first-letter:uppercase">{l}</span>
              </button>
            ))}
          </div>
          <div className="flex min-h-10 items-center justify-between gap-3">
            <p className="tnum text-[13px] text-muted" aria-live="polite">{list.loading ? "Loading" : `${num(list.total)} node${list.total === 1 ? "" : "s"}${list.nodes.length < list.total ? `, ${num(list.nodes.length)} loaded` : ""}, most connected first`}</p>
            {versions.data && versions.data.items.length > 1 && (
              <div className="w-28 shrink-0">
                <label htmlFor="gv" className="sr-only">Version</label>
                <Select id="gv" className="!min-h-10" value={version ?? ""} onChange={(e) => setVersion(e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">Latest</option>
                  {versions.data.items.map((v) => <option key={v.version} value={v.version}>v{v.version}</option>)}
                </Select>
              </div>
            )}
          </div>
        </div>

        <div className={cx("card mt-2 overflow-hidden transition-opacity", list.loading && list.nodes.length > 0 && "opacity-60")}>
          {list.loading && list.nodes.length === 0 ? <div className="p-3"><LoadingBlock label="Loading nodes" rows={6} /></div>
            : list.error ? <div className="p-3"><ErrorState error={list.error} onRetry={list.retry} /></div>
            : list.nodes.length === 0 ? <p className="p-8 text-center text-sm text-muted">No nodes match these filters.</p>
            : (
              <VirtualList<GraphNode>
                items={list.nodes} total={list.total} rowHeight={60} height="min(62dvh, 640px)" label="Graph nodes"
                getKey={(n) => n.id} selectedKey={selected} onSelect={(n) => select(n.id)}
                onEndReached={list.hasMore ? list.loadMore : undefined} loadingMore={list.loadingMore}
                renderRow={(n, st) => (
                  <div className={cx("relative flex h-full items-center gap-3 border-b border-line px-4 transition-colors", st.selected ? "bg-surface-2" : "hover:bg-surface-2/60", st.active && "shadow-[inset_0_0_0_1px_var(--line-strong)]")}>
                    {st.selected && <Marked />}
                    <TypeGlyph type={n.type} size={15} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{n.name}</p>
                      <p className="truncate font-mono text-[11px] text-muted">{n.id}{n.module ? `  ${n.module.split("/").slice(-1)[0]}` : ""}</p>
                    </div>
                    <ConfidenceMeter value={n.confidence} showLabel={false} />
                  </div>
                )}
              />
            )}
        </div>
      </section>

      <section aria-label="Explorer" className="order-1 min-w-0 lg:order-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Segmented<Tab> kind="tabs" label="Explorer views" value={tab} onChange={setTab} options={[{ id: "graph", label: "Graph" }, { id: "detail", label: "Node detail" }, { id: "versions", label: "Versions" }]} />
          {tab === "graph" && selected && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-5 accent-[var(--ink)]" checked={focusMode} onChange={(e) => setFocusMode(e.target.checked)} />Only its neighbourhood</label>}
        </div>

        <div role="tabpanel" id="panel-graph" aria-labelledby="tab-graph" hidden={tab !== "graph"}>
          {tab === "graph" && (
            <div className="rise">
              <div className="relative h-[min(72dvh,560px)] lg:h-[min(76dvh,790px)]">
                <GraphCanvas nodes={view.nodes} edges={view.edges} selectedId={selected} onSelect={select} />
                <AnimatePresence>
                  {picked && (
                    <motion.div key="picked" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16, transition: { duration: 0.14 } }} transition={SPRING}
                      className="absolute inset-x-3 bottom-3 rounded-[18px] border border-line bg-surface p-4 shadow-[var(--shadow)] sm:right-auto sm:w-[23rem] sm:p-5">
                      <div className="flex items-start justify-between gap-2"><TypeTag type={picked.type} /><button type="button" onClick={clear} aria-label="Clear selection" className="press -mr-2 -mt-2 grid size-11 place-items-center rounded-[11px] hover:bg-surface-2"><X size={17} aria-hidden /></button></div>
                      <motion.div key={picked.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                        <p className="title break-words text-lg">{picked.name}</p>
                        {picked.evidence[0] && <p className="mt-1 truncate font-mono text-xs text-muted" title={evidenceRef(picked.evidence[0])}>{evidenceRef(picked.evidence[0]).split("/").slice(-1)[0]}</p>}
                      </motion.div>
                      <div className="mt-3 flex items-center justify-between gap-3"><ConfidenceMeter value={picked.confidence} /><button type="button" onClick={() => setTab("detail")} className="press inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4">Evidence and links<ArrowUpRight size={15} aria-hidden /></button></div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <p className="tnum mt-3 text-[13px] text-muted">Showing {num(view.nodes.length)} of {num(list.total)} nodes{view.capped ? `. Capped at ${MAX_GRAPH_NODES} to stay responsive; narrow the filters to see others.` : "."}</p>
            </div>
          )}
        </div>
        <div role="tabpanel" id="panel-detail" aria-labelledby="tab-detail" hidden={tab !== "detail"}>
          {tab === "detail" && (selected
            ? <div className="rise" key={selected}><NodeDetail projectId={project.id} nodeId={selected} findings={findings.data?.items ?? []} onSelect={select} /></div>
            : <EmptyState title="Select a node">Choose a node from the list or the graph to see its evidence, confidence and relationships.</EmptyState>)}
        </div>
        <div role="tabpanel" id="panel-versions" aria-labelledby="tab-versions" hidden={tab !== "versions"}>
          {tab === "versions" && (versions.data
            ? <div className="rise"><GraphDiffView projectId={project.id} versions={versions.data.items} onSelect={select} /></div>
            : <LoadingBlock label="Loading versions" rows={2} />)}
        </div>
      </section>
    </div>
  );
}

const Marked = () => <motion.span layoutId="node-mark" transition={SPRING} className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-span" aria-hidden="true" />;
