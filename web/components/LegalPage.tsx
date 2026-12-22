import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, ThemeToggle } from "@/components/Brand";
import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site";

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh">
      <div className="sky-band" aria-hidden="true" />
      <header className="shell flex h-20 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3"><ThemeToggle /><Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline">Back to home</Link></div>
      </header>
      <main id="main" tabIndex={-1} className="shell grid gap-x-16 gap-y-10 pb-28 pt-12 outline-none sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,44rem)]">
        <div className="lg:sticky lg:top-16 lg:self-start">
          <h1 className="display text-[clamp(2.75rem,2rem+3.4vw,5rem)]">{title}</h1>
          <p className="mt-5 max-w-md text-pretty text-muted">{intro}</p>
          <p className="tnum mt-4 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
        </div>
        <div className="legal">
          {children}
          <section>
            <h2>Contact</h2>
            {CONTACT_EMAIL ? <p>Questions about this page: <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p> : <p>Questions about this page: use the contact route you received your invitation through.</p>}
          </section>
        </div>
      </main>
    </div>
  );
}
