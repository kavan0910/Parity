import type { Project } from "./types";

/**
 * Projects already on screen, so opening one can draw its header at once and its name can travel from the list to the
 * title. Memory only, never the source of truth (the page still loads the project), and emptied on sign-out.
 */
const seen = new Map<string, Project>();
export const rememberProjects = (items: readonly Project[]) => { for (const p of items) seen.set(p.id, p); };
export const peekProject = (id: string) => seen.get(id);
export const forgetProject = (id: string) => { seen.delete(id); };
export const forgetProjects = () => seen.clear();
