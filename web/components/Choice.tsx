import { Check } from "lucide-react";
import { cx } from "./ui";

export interface ChoiceOption<T extends string> { id: T; label: string; hint: string }
/** Radio cards. The picked one is outlined and ticked, so it does not rely on colour alone. */
export function Choice<T extends string>({ name, options, value, onChange, legend, className }: { name: string; options: readonly ChoiceOption<T>[]; value: T | null; onChange: (v: T) => void; legend: string; className?: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className={cx("grid gap-2", className)}>
        {options.map((o) => {
          const on = value === o.id;
          return (
            <label key={o.id} className={cx("press relative cursor-pointer rounded-[13px] border p-3.5 pr-10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent", on ? "border-ink bg-surface-2 shadow-[inset_0_0_0_1px_var(--ink)]" : "border-line-strong hover:bg-surface-2")}>
              <input type="radio" name={name} value={o.id} checked={on} onChange={() => onChange(o.id)} className="sr-only" />
              <span className="block text-sm font-semibold">{o.label}</span><span className="block text-[13px] text-muted">{o.hint}</span>
              <span aria-hidden="true" className={cx("absolute right-3 top-3.5 grid size-5 place-items-center rounded-full transition-[transform,opacity] duration-200 ease-[var(--ease)]", on ? "bg-ink text-bg" : "scale-50 opacity-0")}><Check size={12} strokeWidth={3.2} /></span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
