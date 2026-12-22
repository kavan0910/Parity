"use client";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage, useQuery } from "@/lib/hooks";
import { extractHeadings } from "@/lib/markdown";
import { Button, EmptyState, ErrorState, LinkButton, LoadingBlock, cx } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { useProject } from "@/components/ProjectContext";
import { Marker } from "@/components/Segmented";
import { useToast } from "@/components/Toast";

export default function DocumentPage() {
  const { project } = useProject();
  const toast = useToast();
  const doc = useQuery(() => api.results.document(project.id), [project.id]);
  const [busy, setBusy] = useState<string | null>(null);
  const headings = useMemo(() => extractHeadings(doc.data?.markdown ?? "").filter((h) => h.level === 2 && h.text !== "Contents"), [doc.data]);

  // the section being read: the last heading above the upper third of the window
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    const read = () => { raf = 0; let id = headings[0]?.id ?? null; for (const h of headings) { const el = document.getElementById(h.id); if (el && el.getBoundingClientRect().top < innerHeight * 0.33) id = h.id; } setHere(id); };
    const on = () => { raf ||= requestAnimationFrame(read); };
    on(); addEventListener("scroll", on, { passive: true });
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [headings]);

  async function download(format: "md" | "json" | "html") {
    setBusy(format);
    try {
      const blob = await api.results.exportBlob(project.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.name.replace(/[^a-z0-9._-]+/gi, "-")}-understanding.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  }

  if (doc.loading && !doc.data) return <LoadingBlock label="Loading document" rows={5} />;
  if (doc.error) return <ErrorState error={doc.error} onRetry={doc.reload} title="Could not load the document" />;
  if (!doc.data?.markdown) {
    return <EmptyState title="No document yet" action={<LinkButton href={`/projects/${project.id}`} variant="primary">Go to runs</LinkButton>}>Run an analysis and the understanding document appears here, with every claim linked to its evidence.</EmptyState>;
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14">
      <title>{`Document · ${project.name} · Parity`}</title>
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <nav aria-label="Document contents">
          <p className="label mb-2 hidden lg:block">Contents</p>
          <ol className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 text-sm [scrollbar-width:none] sm:mx-0 sm:px-0 lg:block lg:overflow-visible lg:border-l lg:border-line">
            {headings.map((h) => (
              <li key={h.id} className="relative">
                {here === h.id && <Marker id="toc" className="absolute inset-y-1.5 -left-px hidden w-[3px] rounded-full bg-span lg:block" />}
                <a href={`#${h.id}`} aria-current={here === h.id ? "location" : undefined} className={cx("flex min-h-10 items-center whitespace-nowrap rounded-[10px] px-3 font-medium transition-colors lg:min-h-9 lg:whitespace-normal lg:px-4 lg:leading-tight", here === h.id ? "text-ink max-lg:bg-surface-2" : "text-muted hover:text-ink")}>{h.text.replace(/^\d+\.\s*/, "")}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="mt-5 flex flex-wrap items-center gap-2 lg:mt-8" role="group" aria-label="Export">
          <span className="flex items-center gap-1.5 text-sm text-muted lg:w-full"><Download size={15} aria-hidden />Export</span>
          {(["md", "json", "html"] as const).map((f) => <Button key={f} onClick={() => download(f)} loading={busy === f} aria-label={`Export as .${f}`} className="!px-3.5">.{f}</Button>)}
        </div>
        {doc.data.version != null && <p className="tnum mt-4 hidden text-[13px] text-muted lg:block">From graph version {doc.data.version}</p>}
      </aside>
      <article className="card rise min-w-0 !rounded-[24px] px-5 py-8 sm:px-10 sm:py-12 xl:px-16"><Markdown source={doc.data.markdown} projectId={project.id} /></article>
    </div>
  );
}
