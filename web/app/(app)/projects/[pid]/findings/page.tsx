"use client";
import Link from "next/link";
import { FileRef } from "@/components/Figure";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, CodeXml, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage, useQuery } from "@/lib/hooks";
import { relTime } from "@/lib/format";
import type { Finding, ResolutionStatus } from "@/lib/types";
import { Button, EmptyState, ErrorState, LoadingBlock, SeverityTag, Textarea, at, cx } from "@/components/ui";
import { Choice } from "@/components/Choice";
import { SPRING, Segmented } from "@/components/Segmented";
import { useProject } from "@/components/ProjectContext";
import { useToast } from "@/components/Toast";

const ANSWERS: Array<{ id: ResolutionStatus; label: string; hint: string }> = [
  { id: "accepted_doc", label: "The document is right", hint: "Queues a re-analysis" },
  { id: "accepted_code", label: "The code is right", hint: "Records that the doc text needs fixing" },
  { id: "dismissed", label: "Not a real problem", hint: "Closes the finding" },
  { id: "needs_reanalysis", label: "Look again", hint: "Queues a re-analysis" },
];
/** A quote from the documentation or from the code, told apart by its file name. */
const isDoc = (source: string) => /\.(md|mdx|rst|txt|adoc|html?|pdf|docx?)\b/i.test(source) || /^docs?\//i.test(source);
const LABEL: Record<string, string> = Object.fromEntries(ANSWERS.map((a) => [a.id, a.label]));

function FindingCard({ f, projectId, onChanged }: { f: Finding; projectId: string; onChanged: (f: Finding) => void }) {
  const toast = useToast();
  const [status, setStatus] = useState<ResolutionStatus | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [changing, setChanging] = useState(false);
  const comments = useQuery(() => api.review.comments(projectId, f.id), [projectId, f.id]);
  const res = f.resolution && f.resolution.status !== "open" ? f.resolution : null;

  async function resolve(e: React.FormEvent) {
    e.preventDefault();
    if (!status) return;
    setBusy(true);
    try {
      const out = await api.review.resolve(projectId, f.id, status, note);
      onChanged({ ...f, resolution: out.resolution });
      setStatus(null); setNote(""); setChanging(false);
      toast(status === "needs_reanalysis" || status === "accepted_doc" ? "Saved. A re-analysis run was queued; follow it on the Overview tab." : "Saved");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }
  async function comment(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    try { await api.review.comment(projectId, f.id, text.trim()); setText(""); comments.reload(); } catch (err) { toast(errorMessage(err), "error"); }
  }

  return (
    <article id={f.id} aria-labelledby={`${f.id}-h`} className={cx("card scroll-mt-28 overflow-hidden !rounded-[24px] target:border-ink", res && !changing && "!bg-transparent")}>
      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <SeverityTag severity={f.severity} />
          {res && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok"><motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={SPRING}><Check size={16} strokeWidth={2.8} aria-hidden /></motion.span>{LABEL[res.status] ?? res.status}</span>}
        </div>
        <h2 id={`${f.id}-h`} className="title mt-3 max-w-3xl text-balance text-[clamp(1.2rem,1.05rem+.6vw,1.6rem)]">{f.title}</h2>
        {f.detail && <p className="mt-2 max-w-prose text-pretty text-muted">{f.detail}</p>}

        {f.quotes.length > 0 && (
          <div className={cx("mt-6 grid gap-3", f.quotes.length > 1 && "md:grid-cols-2")}>
            {f.quotes.slice(0, 4).map((q, i) => {
              const doc = isDoc(q.source);
              return (
                <figure key={i} className="quote">
                  <figcaption className="border-b border-line px-4 py-2.5"><span className="flex items-center gap-2 text-sm font-semibold">{doc ? <FileText size={15} aria-hidden /> : <CodeXml size={15} aria-hidden />}{doc ? "The document says" : "The code says"}</span><span className="mt-0.5 block [overflow-wrap:anywhere] font-mono text-xs text-muted"><FileRef value={q.source} /></span></figcaption>
                  <pre className="m-0 px-4 py-3">{q.text}</pre>
                </figure>
              );
            })}
          </div>
        )}
        {f.item_ids.length > 0 && (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">On the map:
            {f.item_ids.map((id) => <Link key={id} href={`/projects/${projectId}/graph?node=${id}`} className="press inline-flex min-h-8 items-center rounded-[8px] bg-surface-2 px-2 font-mono text-xs font-medium text-ink hover:bg-span hover:text-span-ink">{id}</Link>)}
          </p>
        )}
        {res && !changing && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
            <p>{res.note || "No note."} <span className="text-muted">{res.author ?? "someone"}, {relTime(res.created_at ?? res.at)}</span></p>
            <Button onClick={() => setChanging(true)}>Change the answer</Button>
          </div>
        )}
      </div>

      {(!res || changing) && (
        <form onSubmit={resolve} className="border-t border-line bg-surface-2/50 p-5 sm:p-8">
          <Choice name={`ans-${f.id}`} legend={res ? "Change the answer" : "Which one is right?"} options={ANSWERS} value={status} onChange={setStatus} className="sm:grid-cols-2 xl:grid-cols-4" />
          <AnimatePresence initial={false}>
            {status && (
              <motion.div key="note" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="-mx-1 overflow-hidden px-1">
                <div className="flex flex-col gap-3 pb-1 pt-4 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label htmlFor={`note-${f.id}`} className="mb-2 block text-sm font-semibold">Note (optional)</label>
                    <Textarea id={`note-${f.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} placeholder="Why? This is recorded with your name." className="!min-h-11" rows={1} />
                  </div>
                  <Button type="submit" variant="primary" loading={busy} className="sm:mb-1.5">Save answer</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      )}

      <details className="group border-t border-line">
        <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2 px-5 text-sm font-semibold hover:bg-surface-2 sm:px-8"><ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden />Discussion <span className="tnum font-normal text-muted">{comments.data?.total ?? 0}</span></summary>
        <div className="px-5 pb-6 sm:px-8">
          <ul className="space-y-2">
            {comments.data?.items.map((c) => <li key={c.id} className="rise rounded-[13px] bg-surface-2 p-4 text-sm"><p>{c.text}</p><p className="mt-1 text-[13px] text-muted">{c.author}, {relTime(c.created_at)}</p></li>)}
          </ul>
          <form onSubmit={comment} className="mt-3 space-y-3">
            <label htmlFor={`c-${f.id}`} className="sr-only">Comment on {f.title}</label>
            <Textarea id={`c-${f.id}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} placeholder="Comment for your team" className="min-h-16" />
            <Button type="submit" disabled={!text.trim()}>Comment</Button>
          </form>
        </div>
      </details>
    </article>
  );
}

export default function FindingsPage() {
  const { project, reload } = useProject();
  const q = useQuery(() => api.review.findings(project.id), [project.id]);
  const [show, setShow] = useState<"open" | "all">("open");

  // a link from the graph names one finding: show it, answered or not, once the list is there
  const ready = !!q.data;
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!ready || !id) return;
    if (!document.getElementById(id)) setShow("all"); // eslint-disable-line react-hooks/set-state-in-effect
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 80);
    return () => clearTimeout(t);
  }, [ready]);

  if (q.loading && !q.data) return <LoadingBlock label="Loading findings" rows={3} />;
  if (q.error) return <ErrorState error={q.error} onRetry={q.reload} title="Could not load findings" />;
  const all = q.data?.items ?? [];
  if (all.length === 0) {
    return <EmptyState title="Nothing to check">Run a verify pass with your own requirements documents and contradictions appear here for review.</EmptyState>;
  }
  const isOpen = (f: Finding) => !f.resolution || f.resolution.status === "open";
  const order = { high: 0, medium: 1, low: 2 };
  const list = all.filter((f) => show === "all" || isOpen(f)).sort((a, b) => order[a.severity] - order[b.severity]);
  const open = all.filter(isOpen).length;

  const answered = all.length - open;

  return (
    <div>
      <title>{`Findings · ${project.name} · Parity`}</title>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1 basis-72">
          <p className="tnum font-semibold">{open === 0 ? "Every finding is answered" : `${open} of ${all.length} open`}</p>
          {all.length <= 40 && <div className="mt-2 flex max-w-md gap-1" aria-hidden="true">{all.map((_, i) => <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full origin-left rounded-full bg-ok transition-transform duration-500 ease-[var(--ease)]" style={{ transform: `scaleX(${i < answered ? 1 : 0})` }} /></span>)}</div>}
        </div>
        <Segmented label="Show" value={show} onChange={setShow} options={[{ id: "open", label: "Open" }, { id: "all", label: "All" }]} />
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        {list.length === 0 && <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}><EmptyState title="All done">You answered every finding. Start a re-analysis from the Overview tab to refresh the document.</EmptyState></motion.div>}
        {list.map((f, i) => (
          <motion.div key={f.id} layout="position" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 90, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }} transition={SPRING} className="mb-5">
            <div className="rise" style={at(i)}><FindingCard f={f} projectId={project.id} onChanged={(u) => { q.setData((d) => d && { ...d, items: d.items.map((x) => (x.id === u.id ? u : x)) }); reload(); }} /></div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
