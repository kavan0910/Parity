"use client";
import { useState } from "react";

/* Parity's map of its own sample library service (eval/repos/spring-lite). The code and the line numbers are the file's. */
const RULES = [
  { t: "Suspended member borrow restriction", a: 21, z: 23 },
  { t: "Maximum loan limit check", a: 24, z: 26 },
  { t: "Book copy availability check", a: 28, z: 30 },
  { t: "Decrement available copies", a: 31, z: 31 },
  { t: "Calculate loan due date", a: 33, z: 33 },
] as const;
const FROM = 20;
const CODE = `public Loan checkout(Member member, Long bookId) {
    if (member.isSuspended()) {
        throw new IllegalStateException("Suspended members cannot borrow");
    }
    if (loans.countByMemberIdAndReturnedOnIsNull(member.getId()) >= maxLoans) {
        throw new IllegalStateException("Loan limit reached");
    }
    Book book = books.findById(bookId).orElseThrow();
    if (book.getCopiesAvailable() < 1) {
        throw new IllegalStateException("No copies available");
    }
    book.setCopiesAvailable(book.getCopiesAvailable() - 1);
    Loan loan = new Loan();
    loan.setDueDate(LocalDate.now().plusDays(14));
    return loans.save(loan);
}`.split("\n");
const cite = (r: (typeof RULES)[number]) => (r.a === r.z ? `line ${r.a}` : `lines ${r.a} to ${r.z}`);

/** Pick a rule and the marker travels to the lines it cites. */
export function Evidence() {
  const [on, setOn] = useState(0);
  const r = RULES[on]!;
  return (
    <div className="ev">
      <div role="group" aria-label="Business rules found in LoanService.java" className="ev-rules">
        {RULES.map((x, i) => (
          <button key={x.t} type="button" aria-pressed={on === i} onClick={() => setOn(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}>
            <span>{x.t}</span><span className="tnum">{cite(x)}</span>
          </button>
        ))}
      </div>
      <figure className="night ev-code" style={{ "--a": r.a - FROM, "--n": r.z - r.a + 1 } as React.CSSProperties}>
        <figcaption><span>LoanService.java</span><span aria-live="polite" className="tnum">{cite(r)}</span></figcaption>
        <pre tabIndex={0} aria-label="Source of the checkout method"><span className="ev-mark" aria-hidden="true" /><code>{CODE.map((l, i) => { const n = FROM + i; return <span key={n} data-on={n >= r.a && n <= r.z || undefined}><i aria-hidden="true">{n}</i>{l || " "}</span>; })}</code></pre>
      </figure>
    </div>
  );
}
