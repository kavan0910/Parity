"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Check, OctagonAlert } from "lucide-react";

interface T { id: number; text: string; tone: "ok" | "error"; leaving?: boolean }
const Ctx = createContext<{ toast: (text: string, tone?: T["tone"]) => void } | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const toast = useCallback((text: string, tone: T["tone"] = "ok") => {
    const id = ++seq;
    setItems((x) => [...x.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((x) => x.map((i) => (i.id === id ? { ...i, leaving: true } : i))), 5000);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 5200);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {/* above the phone tab bar and the home indicator */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} data-leaving={i.leaving || undefined} className="toast pointer-events-auto flex max-w-md items-start gap-3 rounded-[14px] bg-primary px-4 py-3 text-sm font-medium text-primary-ink shadow-[var(--shadow)]">
            {i.tone === "ok" ? <Check size={17} strokeWidth={2.6} className="mt-0.5 shrink-0 text-span" aria-hidden /> : <OctagonAlert size={17} className="mt-0.5 shrink-0 text-span" aria-hidden />}
            <span className="min-w-0 break-words">{i.tone === "error" && <span className="sr-only">Error: </span>}{i.text}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast outside ToastProvider");
  return v.toast;
}
