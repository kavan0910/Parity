"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { errorMessage, useQuery } from "@/lib/hooks";
import { dateTime } from "@/lib/format";
import type { Member, Role } from "@/lib/types";
import { Button, Dialog, EmptyState, ErrorState, Field, Input, LoadingBlock, Notice, PageHeader, Select } from "@/components/ui";
import { SPRING } from "@/components/Segmented";
import { useToast } from "@/components/Toast";

const ROLES: Array<{ id: Role; blurb: string }> = [
  { id: "owner", blurb: "Everything, including members and deletion" },
  { id: "admin", blurb: "Manage members, projects and audit log" },
  { id: "member", blurb: "Create projects, run analyses, review" },
  { id: "viewer", blurb: "Read only" },
];

export default function MembersPage() {
  const { workspace, user } = useAuth();
  const wid = workspace?.id;
  const toast = useToast();
  const members = useQuery(() => api.workspaces.members(wid!), [wid], !!wid);
  const canManage = workspace?.role === "owner" || workspace?.role === "admin";
  const audit = useQuery(() => api.workspaces.audit(wid!), [wid, canManage], !!wid && canManage);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [issued, setIssued] = useState<string | null>(null);
  const [joinToken, setJoinToken] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await api.workspaces.invite(wid!, email.trim(), role); setEmail(""); setIssued(r.token); audit.reload(); toast("Invitation created"); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  async function join(e: React.FormEvent) {
    e.preventDefault();
    setJoinBusy(true); setJoinError(null);
    try { await api.workspaces.acceptInvite(joinToken.trim()); toast("Joined workspace"); window.location.reload(); } catch (err) { setJoinError(errorMessage(err)); } finally { setJoinBusy(false); }
  }
  async function remove() {
    if (!removing) return;
    setRemoveBusy(true);
    try { await api.workspaces.removeMember(wid!, removing.user_id); toast(`Removed ${removing.email}`); setRemoving(null); members.reload(); audit.reload(); } catch (err) { toast(errorMessage(err), "error"); } finally { setRemoveBusy(false); }
  }

  return (
    <>
      <title>Members · Parity</title>
      <PageHeader eyebrow={workspace?.name} title="Members">People who can see and work on this workspace&apos;s projects.</PageHeader>
      {members.loading && !members.data ? <LoadingBlock label="Loading members" rows={4} /> : members.error ? <ErrorState error={members.error} onRetry={members.reload} /> : members.data?.items.length === 0 ? <EmptyState title="No members" /> : (
        <ul aria-label="Workspace members" className="card rise mb-16 divide-y divide-line overflow-hidden !rounded-[24px]">
          <AnimatePresence initial={false}>
            {members.data?.items.map((m) => (
              <motion.li key={m.user_id} layout="position" exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }} transition={SPRING} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 sm:px-7">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold" aria-hidden="true">{(m.name ?? m.email).slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0 flex-1 basis-40"><p className="truncate font-semibold">{m.name ?? m.email}{m.user_id === user?.id && <span className="ml-2 font-normal text-muted">you</span>}</p><p className="truncate text-sm text-muted">{m.email}</p></div>
                <span className="w-20 text-sm font-semibold capitalize">{m.role}</span>
                <span className="hidden w-40 text-sm text-muted md:block">{m.created_at ? `Joined ${dateTime(m.created_at).split(",")[0]}` : ""}</span>
                <span className="flex w-24 justify-end empty:hidden max-sm:ml-11 max-sm:justify-start sm:empty:flex">{canManage && m.user_id !== user?.id && <Button variant="ghost" className="!px-3" onClick={() => setRemoving(m)} aria-label={`Remove ${m.email}`}>Remove</Button>}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="mb-16 grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="inv-h">
          <h2 id="inv-h" className="title text-2xl">Invite a member</h2>
          {canManage ? (
            <>
              <form onSubmit={add} className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
                <Field label="Email" htmlFor="m-email"><Input id="m-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com" /></Field>
                <Field label="Role" htmlFor="m-role"><Select id="m-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.id[0]!.toUpperCase() + r.id.slice(1)}</option>)}</Select></Field>
                <Button type="submit" variant="primary" loading={busy}>Invite</Button>
              </form>
              <p key={role} className="rise mt-3 text-sm text-muted">{ROLES.find((r) => r.id === role)?.blurb}.</p>
              {error && <div className="mt-4"><Notice tone="danger">{error}</Notice></div>}
              {issued && (
                <div className="rise mt-5 rounded-[18px] border border-line bg-surface p-5" role="status">
                  <p className="font-semibold">Invitation created</p>
                  <p className="mt-1 text-sm text-muted">Send this one-time code to the invitee, who accepts it under &quot;Join a workspace&quot; while signed in with that email address. It expires and is shown only now.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-[10px] bg-surface-2 px-3 py-2.5 font-mono text-xs">{issued}</code><Button onClick={() => navigator.clipboard.writeText(issued).then(() => toast("Code copied"), () => toast("Could not copy. Select the code instead.", "error"))}><Copy size={15} aria-hidden />Copy</Button></div>
                </div>
              )}
            </>
          ) : <div className="mt-4"><Notice tone="info">Only owners and admins can change membership.</Notice></div>}
        </section>

        <section aria-labelledby="join-h">
          <h2 id="join-h" className="title text-2xl">Join a workspace</h2>
          <form onSubmit={join} className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
            <Field label="Invitation code" htmlFor="j-token"><Input id="j-token" required value={joinToken} onChange={(e) => setJoinToken(e.target.value)} autoComplete="off" /></Field>
            <Button type="submit" loading={joinBusy}>Join</Button>
          </form>
          {joinError && <div className="mt-4"><Notice tone="danger">{joinError}</Notice></div>}
        </section>
      </div>

      {canManage && (
        <section aria-labelledby="audit-h">
          <h2 id="audit-h" className="title mb-4 text-2xl">Audit log</h2>
          {audit.loading && !audit.data ? <LoadingBlock label="Loading audit log" rows={2} /> : audit.error ? <ErrorState error={audit.error} onRetry={audit.reload} /> : (
            <ul className="divide-y divide-line border-y border-line">{[...(audit.data?.items ?? [])].sort((p, q) => q.at.localeCompare(p.at)).map((a) => <li key={a.id} className="grid gap-x-6 gap-y-0.5 py-3.5 text-sm sm:grid-cols-[150px_190px_minmax(0,1fr)_auto]"><span className="tnum text-muted">{dateTime(a.at)}</span><span className="font-mono text-[13px] font-medium">{a.action}</span><span className="break-words">{a.target}</span><span className="break-all text-muted">{a.actor}</span></li>)}</ul>
          )}
        </section>
      )}

      <Dialog open={!!removing} onClose={() => setRemoving(null)} title="Remove member?" footer={<><Button onClick={() => setRemoving(null)}>Cancel</Button><Button variant="danger" onClick={remove} loading={removeBusy}>Remove</Button></>}>
        <p className="text-sm"><strong>{removing?.email}</strong> will lose access to every project in this workspace immediately.</p>
      </Dialog>
    </>
  );
}
