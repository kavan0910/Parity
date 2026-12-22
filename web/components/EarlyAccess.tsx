"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { X } from "lucide-react";

const KEY = "parity-early-access-seen", EVENT = "parity:early-access";
const subscribe = (f: () => void) => { addEventListener(EVENT, f); return () => removeEventListener(EVENT, f); };
let closed = false; // still closes when storage is blocked
const isClosed = () => { try { return closed || localStorage.getItem(KEY) === "1"; } catch { return closed; } };

/** Early access terms, shown after login instead of on the public page. Closing it is remembered in this browser. */
export function EarlyAccess() {
  const hidden = useSyncExternalStore(subscribe, isClosed, () => true);
  if (hidden) return null;
  const close = () => {
    closed = true;
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    dispatchEvent(new Event(EVENT));
    document.getElementById("main")?.focus({ preventScroll: true });
  };
  return (
    <section aria-labelledby="early-h" className="card rise mb-8 flex items-start gap-4 p-5 sm:p-6">
      <div className="min-w-0 flex-1">
        <h2 id="early-h" className="title text-lg">You are in early access</h2>
        <p className="mt-1 max-w-prose text-pretty text-sm text-muted">Parity is free while billing is not enabled, and your workspace has a hard spending cap. <Link href="/usage" className="font-semibold text-ink underline underline-offset-4">See usage and plan</Link></p>
      </div>
      <button type="button" onClick={close} aria-label="Close the early access note" className="press -mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"><X size={18} aria-hidden /></button>
    </section>
  );
}
