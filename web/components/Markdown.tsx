"use client";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Children, isValidElement, type ReactNode } from "react";
import { NODE_ID, preprocess, slugify } from "@/lib/markdown";

function textOf(node: ReactNode): string {
  return Children.toArray(node).map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : "")).join("");
}

export function Markdown({ source, projectId }: { source: string; projectId: string }) {
  const components: Components = {
    h2: ({ children }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
    h3: ({ children }) => <h3 id={slugify(textOf(children))}>{children}</h3>,
    strong: ({ children }) => {
      const t = textOf(children).trim();
      return NODE_ID.test(t)
        ? <Link href={`/projects/${projectId}/graph?node=${t}`} className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] font-semibold !text-ink !no-underline transition-colors hover:bg-span hover:!text-span-ink">{t}</Link>
        : <strong>{children}</strong>;
    },
    a: ({ href, children }) => /^https?:\/\//.test(href ?? "") ? <a href={href} rel="noopener noreferrer" target="_blank">{children}</a> : <a href={href}>{children}</a>,
    pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
    table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
  };
  return (
    <div className="prose-doc">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>{preprocess(source)}</ReactMarkdown>
    </div>
  );
}
