"use client";
import { FileRef } from "./Figure";
import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage, useQuery } from "@/lib/hooks";
import { evidenceRef, relTime, typeLabel } from "@/lib/format";
import type { Evidence, Finding, GraphEdge, GraphNode } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Button, ConfidenceMeter, ErrorState, LoadingBlock, Notice, SeverityTag, Textarea, TypeTag } from "./ui";
import { useToast } from "./Toast";

export function EvidenceQuote({ ev }: { ev: Evidence }) {
  return (
    <figure className="quote">
      <figcaption className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 font-mono text-xs font-medium">
        <span className="min-w-0 [overflow-wrap:anywhere]"><FileRef value={evidenceRef(ev)} /></span>
        {ev.symbol && <span className="shrink-0 text-muted">{ev.symbol}</span>}
      </figcaption>
      <pre className="m-0 px-4 py-3">{ev.quote}</pre>
    </figure>
  );
}

const CONFIDENCE_WHY: Record<string, string> = {
  low: "Confidence is derived from evidence, not claimed by the model. Low means the quote supports the node only weakly or comes from a single static fact.",
  medium: "Medium means at least one verified quote supports the claim, but no corroborating second source was found.",
  high: "High means multiple verified quotes agree. No node reaches this by model assertion alone.",
};

export function NodeDetail({ projectId, nodeId, findings, onSelect }: { projectId: string; nodeId: string; findings: Finding[]; onSelect: (id: string) => void }) {
  const detail = useQuery(() => api.graph.node(projectId, nodeId), [projectId, nodeId]);
  const comments = useQuery(() => api.review.comments(projectId, nodeId), [projectId, nodeId]);
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  if (detail.loading && !detail.data) return <LoadingBlock label="Loading node" rows={3} />;
  if (detail.error || !detail.data) return <ErrorState error={detail.error ?? new Error("Not found")} onRetry={detail.reload} title="Could not load this node" />;
  const { node, edges, neighbours } = detail.data;
  const byId = new Map<string, GraphNode>(neighbours.map((n) => [n.id, n]));
  const out = edges.filter((e) => e.source === node.id);
  const inn = edges.filter((e) => e.target === node.id);
  const related = findings.filter((f) => f.item_ids.includes(node.id));

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api.review.comment(projectId, nodeId, text.trim());
      setText("");
      comments.reload();
      toast("Comment added");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const rel = (list: GraphEdge[], dir: "out" | "in") => (
    <ul className="divide-y divide-line">
      {list.map((e) => {
        const otherId = dir === "out" ? e.target : e.source, other = byId.get(otherId), I = dir === "out" ? ArrowUpRight : ArrowDownLeft;
        return (
          <li key={e.id}>
            <button type="button" onClick={() => onSelect(otherId)} className="group flex min-h-12 w-full items-center gap-3 text-left text-sm">
              <I size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
              <span className="w-24 shrink-0 text-muted">{typeLabel(e.type)}</span>
              <span className="min-w-0 flex-1 truncate font-semibold underline-offset-4 group-hover:underline">{other?.name ?? otherId}</span>
              <ConfidenceMeter value={e.confidence} showLabel={false} />
            </button>
          </li>
        );
      })}
    </ul>
  );
  const H = "title mb-3 text-lg";

  return (
    <article aria-label={`Node ${node.name}`} className="card space-y-9 !rounded-[24px] p-5 sm:p-8">
      <header>
        <div className="flex flex-wrap items-center gap-3"><TypeTag type={node.type} /><span className="font-mono text-xs text-muted">{node.id}</span>
          {node.quirk && <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-[13px] font-semibold text-warn">Quirk</span>}
          {node.suspected_bug && <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-[13px] font-semibold text-danger">Suspected bug</span>}</div>
        <h2 className="display mt-3 break-words text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)]">{node.name}</h2>
        {node.module && <p className="mt-2 [overflow-wrap:anywhere] font-mono text-xs text-muted"><FileRef value={node.module} /></p>}
        {node.responsibility && <p className="mt-4 max-w-prose text-pretty text-base">{node.responsibility}</p>}
      </header>

      <section aria-labelledby="ev-h">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3"><h3 id="ev-h" className="title text-lg">Evidence</h3><span className="flex items-center gap-2 text-sm text-muted">Confidence <ConfidenceMeter value={node.confidence} /></span></div>
        {node.evidence.length === 0 ? <Notice tone="warn">No quote is attached to this node.</Notice> : <div className="space-y-3">{node.evidence.map((ev, i) => <EvidenceQuote key={i} ev={ev} />)}</div>}
        <p className="mt-3 max-w-prose text-[13px] text-muted">{CONFIDENCE_WHY[node.confidence]} Backed by {node.evidence.length} quote{node.evidence.length === 1 ? "" : "s"}.</p>
      </section>

      {(out.length > 0 || inn.length > 0) && (
        <section aria-labelledby="rel-h">
          <h3 id="rel-h" className={H}>Relationships <span className="tnum font-normal text-muted">{edges.length}</span></h3>
          <div className="grid gap-x-10 gap-y-5 xl:grid-cols-2">
            {out.length > 0 && <div className="min-w-0"><p className="label border-b border-line pb-2">Outgoing</p>{rel(out, "out")}</div>}
            {inn.length > 0 && <div className="min-w-0"><p className="label border-b border-line pb-2">Incoming</p>{rel(inn, "in")}</div>}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="fi-h">
          <h3 id="fi-h" className={H}>Findings that mention this node</h3>
          <ul className="space-y-2">
            {related.map((f) => <li key={f.id}><Link href={`/projects/${projectId}/findings#${f.id}`} className="press flex min-h-12 items-center gap-4 rounded-[13px] border border-line px-4 py-3 text-sm font-medium hover:bg-surface-2"><SeverityTag severity={f.severity} />{f.title}</Link></li>)}
          </ul>
        </section>
      )}

      <section aria-labelledby="cm-h">
        <h3 id="cm-h" className={H}>Comments</h3>
        {comments.data?.items.length ? (
          <ul className="mb-4 space-y-2">{comments.data.items.map((c) => <li key={c.id} className="rise rounded-[13px] bg-surface-2 p-4 text-sm"><p>{c.text}</p><p className="mt-1 text-[13px] text-muted">{c.author ?? "someone"}, {relTime(c.created_at)}</p></li>)}</ul>
        ) : <p className="mb-4 text-sm text-muted">{comments.loading ? "Loading comments" : "No comments on this node yet."}</p>}
        <form onSubmit={addComment} className="space-y-3">
          <label htmlFor="cmt" className="sr-only">Add a comment on {node.name}</label>
          <Textarea id="cmt" value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} placeholder="Add context for reviewers" />
          <Button type="submit" loading={busy} disabled={!text.trim()}>Comment</Button>
        </form>
      </section>
    </article>
  );
}
