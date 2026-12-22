"use client";
import { ViewTransition, type ReactNode } from "react";

/** Wraps a page so route changes travel: forward into a project, back out of it, or a plain rise. CSS is in globals.css. */
export function Travel({ children }: { children: ReactNode }) {
  const by = { forward: "fwd", back: "back", default: "page" };
  return <ViewTransition enter={by} exit={by} default="none">{children}</ViewTransition>;
}
