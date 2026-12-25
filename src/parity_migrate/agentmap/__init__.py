"""Agent map: make a service easy and cheap for a model to navigate (see builder.py and lookup.py).

Built automatically at the two moments a model first meets a service:
* the legacy service is introduced: after `extract` (legacy map in facts/agentmap/), and re-seeded with the
  analysis graph's evidenced rules after `analyze`;
* the new service is generated: after `generate`, into target_code/.agent/ with an AGENTS.md section, committed
  as its own agent commit so it ships with the repository.

Both hooks are best effort: a failure is logged and never fails the stage. PARITY_AGENTMAP=0 turns them off.
The automatic builds start no other program: they use Parity's own tree-sitter facts, and run graphify only when
PARITY_GRAPHIFY opts in (a path or 1). `parity map build` uses graphify whenever it is installed.
"""
from __future__ import annotations

import logging
import os
from pathlib import Path

from .builder import MAP_DIR, MapReport, build_map, write_agents_md
from .lookup import Hit, MapError, add_checkpoint, find, load_checkpoints, seed_from_graph, show

__all__ = ["MAP_DIR", "Hit", "MapError", "MapReport", "add_checkpoint", "build_map", "find", "load_checkpoints",
           "seed_from_graph", "show", "write_agents_md", "legacy_paths", "target_paths", "build_legacy",
           "build_target", "seed_legacy", "enabled", "auto_graphify"]

log = logging.getLogger(__name__)
MAP_FILES = (f"{MAP_DIR}/", "AGENTS.md", "CLAUDE.md")


def enabled() -> bool:
    return os.environ.get("PARITY_AGENTMAP", "1").lower() not in ("0", "off", "false", "no")


def auto_graphify() -> bool:
    """Whether the automatic (pipeline) builds may run graphify: only on an explicit PARITY_GRAPHIFY opt-in, so
    the offline pipeline keeps its no-subprocess guarantee."""
    v = os.environ.get("PARITY_GRAPHIFY", "").strip().lower()
    return bool(v) and v not in ("0", "off", "false", "no")


def legacy_paths(proj) -> tuple[Path, Path]:
    return proj.code, proj.facts / "agentmap"


def target_paths(proj) -> tuple[Path, Path]:
    from ..migrate.paths import Phase2Layout
    code = Phase2Layout(proj).target_code
    return code, code / MAP_DIR


def seed_legacy(proj) -> int:
    from ..graph import load_latest
    repo, map_dir = legacy_paths(proj)
    graph = load_latest(proj.graph_dir)
    return seed_from_graph(map_dir, repo, graph) if graph and (map_dir / "index.toon").exists() else 0


def build_legacy(proj, ast=None, use_graphify: bool | None = None) -> MapReport:
    repo, map_dir = legacy_paths(proj)
    use_graphify = auto_graphify() if use_graphify is None else use_graphify
    rep = build_map(repo, map_dir, name=proj.meta().name, ast=ast, use_graphify=use_graphify)
    seed_legacy(proj)
    return rep


def build_target(proj, use_graphify: bool | None = None, commit: bool = True) -> MapReport | None:
    """Map target_code/ and commit only the map files. Skipped (None) while people have uncommitted work
    there: committing would sweep their changes into an agent commit."""
    from ..migrate import targetrepo
    repo, map_dir = target_paths(proj)
    use_graphify = auto_graphify() if use_graphify is None else use_graphify
    if not repo.is_dir():
        raise MapError("no target_code/ yet: run `parity generate` first")
    is_repo = targetrepo.is_repo(proj)
    if commit and is_repo and targetrepo.dirty_paths(proj):
        log.warning("agent map not rebuilt: target_code/ has uncommitted changes")
        return None
    rep = build_map(repo, map_dir, name=f"{proj.meta().name} (migrated)", use_graphify=use_graphify,
                    agents_md=True)
    if commit and is_repo:
        dirty = targetrepo.dirty_paths(proj)
        if dirty and all(p.startswith(MAP_FILES) for p in dirty):
            targetrepo.commit_all(proj, f"agent map: {rep.types} types, {rep.functions} functions, "
                                        f"{rep.entries} entry points ({rep.source})")
    return rep


def hook(label: str, fn, *args, **kwargs):
    """Run a map build from a pipeline stage: never raise, never block the stage."""
    if not enabled():
        return None
    try:
        return fn(*args, **kwargs)
    except Exception as e:  # noqa: BLE001 - the map is an aid; the stage's own result matters more
        log.warning("agent map (%s) skipped: %s", label, e)
        return None
