"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronLeft, FileArchive, UploadCloud } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/hooks";
import { validateArchive, validateGitUrl } from "@/lib/validate";
import { Button, Card, Field, Input, Notice, PageHeader, at, cx } from "@/components/ui";
import { Segmented } from "@/components/Segmented";
import { MigrationJourney } from "@/components/MigrationJourney";

export default function NewProject() {
  const { workspace } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"git" | "upload">("git");
  const [git, setGit] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ name?: string; source?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setErrors((e) => ({ ...e, source: validateArchive(f) ?? undefined }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fe: typeof errors = {};
    if (name.trim().length < 2) fe.name = "Give the project a name (2 to 80 characters).";
    if (mode === "git") fe.source = validateGitUrl(git) ?? undefined;
    else fe.source = file ? validateArchive(file) ?? undefined : "Choose an archive to upload.";
    setErrors(fe);
    if (fe.name || fe.source || !workspace) return;
    setBusy(true);
    setServerError(null);
    try {
      let pid = created;
      if (!pid) {
        pid = (await api.projects.create(workspace.id, name.trim())).id;
        setCreated(pid);
      }
      if (mode === "git") await api.projects.setGitSource(pid, git.trim());
      else await api.projects.uploadSource(pid, file!);
      router.push(`/projects/${pid}`);
    } catch (err) {
      setServerError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <title>New project · Parity</title>
      <nav aria-label="Breadcrumb" className="mb-2"><Link href="/dashboard" transitionTypes={["back"]} className="group -ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ChevronLeft size={16} className="transition-transform group-hover:-translate-x-0.5" aria-hidden />All migrations</Link></nav>
      <PageHeader title="Connect the legacy app">
        Point us at the code. Nothing runs until you have seen the estimated cost on the next screen.
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start xl:gap-16">
        <Card className="rise !rounded-[24px] p-5 sm:p-8">
          <form onSubmit={submit} noValidate className="space-y-7">
            <Field label="Project name" htmlFor="pname" error={errors.name}>
              <Input id="pname" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="orders-service" aria-invalid={!!errors.name} disabled={!!created} />
            </Field>

            <div className="space-y-4">
              <p className="text-sm font-semibold" id="src-l">Where is the source?</p>
              <Segmented label="Source type" value={mode} onChange={(m) => { setMode(m); setErrors((x) => ({ ...x, source: undefined })); }} options={[{ id: "git", label: "Git URL" }, { id: "upload", label: "Upload archive" }]} />
              <div key={mode} className="rise">
                {mode === "git" ? (
                  <Field label="Repository URL" htmlFor="git" error={errors.source} hint="Public https URLs only. Private, loopback and link-local hosts are rejected.">
                    <Input id="git" type="url" inputMode="url" value={git} onChange={(e) => setGit(e.target.value)} placeholder="https://github.com/org/repo" aria-invalid={!!errors.source} />
                  </Field>
                ) : (
                  <Field label="Archive" htmlFor="file" error={errors.source} hint=".zip, .tar.gz or .tgz, up to 100 MB. Secrets are redacted at ingest.">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
                      className={cx("flex flex-col items-center gap-3 rounded-[16px] border-2 border-dashed px-4 py-9 text-center transition-[border-color,background-color,transform] duration-200", drag ? "scale-[1.015] border-span bg-accent-soft" : "border-line-strong")}
                    >
                      {file ? <FileArchive key={file.name} size={28} className="rise text-ink" aria-hidden /> : <UploadCloud size={28} className={cx("text-muted transition-transform duration-200", drag && "-translate-y-1")} aria-hidden />}
                      <p className="max-w-full break-words text-sm">{file ? <><span className="font-semibold">{file.name}</span> <span className="tnum text-muted">{(file.size / 1048576).toFixed(1)} MB</span></> : drag ? "Drop it here" : "Drop an archive here, or"}</p>
                      <Button onClick={() => input.current?.click()}>{file ? "Choose a different file" : "Choose file"}</Button>
                      <input ref={input} id="file" type="file" accept=".zip,.tar.gz,.tgz,application/zip,application/gzip" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
                    </div>
                  </Field>
                )}
              </div>
            </div>

            {created && <Notice tone="info">Project created. Fix the source and submit again to continue.</Notice>}
            {serverError && <Notice tone="danger" title="Could not add the source">{serverError}</Notice>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" loading={busy}>Create project</Button>
              <Link href="/dashboard" transitionTypes={["back"]} className="press inline-flex min-h-11 items-center rounded-[11px] px-5 text-sm font-semibold hover:bg-surface-2">Cancel</Link>
            </div>
          </form>
        </Card>
        <div className="rise" style={at(2)}>
          <MigrationJourney first="You are here"><p className="title max-w-sm p-5 pb-10 text-xl sm:p-8 sm:pb-16">Parity reads a copy. Your repository is never changed.</p></MigrationJourney>
        </div>
      </div>
    </>
  );
}
