import Link from "next/link";
import { BayPicture } from "@/components/BayPicture";
import { LinkButton } from "@/components/ui";
import { Logo } from "@/components/Brand";
import { STATIC_SITE } from "@/lib/site";

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <BayPicture className="-z-10" />
      <header className="shell flex h-20 items-center"><Logo /></header>
      <main id="main" tabIndex={-1} className="shell flex flex-1 flex-col items-start pt-[3vh] outline-none">
        <h1 className="display rise text-[clamp(2.4rem,1.2rem+4.6vw,6rem)]">This span was never built.</h1>
        <p className="rise mt-4 max-w-md text-pretty">There is no page at this address, or it moved. Nothing is broken on your side.</p>
        <div className="rise mt-5 flex flex-wrap items-center gap-2"><LinkButton href="/" variant="primary">Back to Parity</LinkButton>{!STATIC_SITE && <Link href="/dashboard" className="inline-flex min-h-11 items-center px-4 text-sm font-semibold underline underline-offset-4">Your migrations</Link>}</div>
      </main>
    </div>
  );
}
