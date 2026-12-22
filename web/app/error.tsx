"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui";
import { MiniSpan } from "@/components/Viaduct";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="relative isolate min-h-dvh">
      <div className="sky-band" aria-hidden="true" />
      <main id="main" tabIndex={-1} className="shell flex min-h-dvh flex-col items-start justify-center outline-none">
        <MiniSpan planned className="mb-8 w-56" />
        <h1 className="display text-[clamp(2.4rem,1.8rem+3vw,4.5rem)]">That did not work.</h1>
        <p className="mt-5 max-w-md text-pretty text-muted">An unexpected error stopped this page. Your data is unaffected. Try again, and if it keeps happening, reload the page.</p>
        <Button variant="primary" onClick={() => retry()} className="mt-7">Try again</Button>
      </main>
    </div>
  );
}
