"""`parity map ...`: build, search and annotate the agent map.

PATH is a Parity project folder or any repository. For a project, --side picks the legacy copy (code/, map in
facts/agentmap/) or the generated service (target_code/, map in target_code/.agent/); the default is target
when it exists. For a plain repository the map lives in PATH/.agent/.
"""
from __future__ import annotations

from pathlib import Path

import click


def _locate(path: Path, side: str | None) -> tuple[object | None, Path, Path, str]:
    """(project or None, repo, map_dir, side)."""
    from . import MAP_DIR, legacy_paths, target_paths
    if (path / "project.json").exists():
        from ..project import Project
        proj = Project.load(path)
        tcode, _ = target_paths(proj)
        side = side or ("target" if tcode.is_dir() else "legacy")
        repo, map_dir = (target_paths if side == "target" else legacy_paths)(proj)
        return proj, repo, map_dir, side
    if side:
        raise click.UsageError("--side applies to a Parity project folder; PATH is a plain repository")
    return None, path.resolve(), path.resolve() / MAP_DIR, "repo"


_path = click.argument("path", type=click.Path(exists=True, file_okay=False, path_type=Path), default=".")
_side = click.option("--side", type=click.Choice(["legacy", "target"]), default=None,
                     help="Project folders only: legacy code/ or the generated target_code/ (default: target if present).")


def register(main: click.Group) -> None:
    @main.group("map")
    def map_group() -> None:
        """Agent map: a token-cheap index (TOON) and checkpoints so models jump straight to the right code."""

    @map_group.command("build")
    @_path
    @_side
    @click.option("--no-graphify", is_flag=True, help="Use only Parity's tree-sitter facts (no graphify pass).")
    @click.option("--no-commit", is_flag=True, help="target side: write the map but do not commit it.")
    def build_cmd(path: Path, side, no_graphify: bool, no_commit: bool) -> None:
        """Build or refresh the map (graphify code graph + tree-sitter line ranges + entry points)."""
        from . import MapError, build_legacy, build_map, build_target
        proj, repo, map_dir, side = _locate(path, side)
        try:
            if side == "legacy":
                rep = build_legacy(proj, use_graphify=not no_graphify)
            elif side == "target":
                rep = build_target(proj, use_graphify=not no_graphify, commit=not no_commit)
                if rep is None:
                    raise click.ClickException("target_code/ has uncommitted changes: commit or remove them first "
                                               "(or use --no-commit)")
            else:
                rep = build_map(repo, map_dir, use_graphify=not no_graphify, agents_md=True)
        except MapError as e:
            raise click.ClickException(str(e))
        click.echo(f"agent map: {map_dir}")
        click.echo(f"  {rep.files} files, {rep.chapters} chapters, {rep.entries} entry points, {rep.types} types, "
                   f"{rep.functions} functions ({rep.source})")
        if rep.source_tokens:
            pct = 100 * rep.index_tokens / rep.source_tokens
            click.echo(f"  index about {rep.index_tokens:,} tokens, the code it covers about {rep.source_tokens:,} "
                       f"({pct:.0f}%)")
        if rep.note:
            click.echo(f"  note: {rep.note}")
        if rep.changed_files:
            click.echo(f"  changed since the last map: {len(rep.changed_files)} files")
        if rep.stale_checkpoints:
            click.echo(f"  stale checkpoints (code changed, re-verify): {', '.join(rep.stale_checkpoints)}")

    @map_group.command("find")
    @_path
    @click.argument("query")
    @_side
    @click.option("--limit", type=click.IntRange(1, 50), default=8, show_default=True)
    @click.option("--code", "with_code", is_flag=True, help="Also print the code of the best hit.")
    def find_cmd(path: Path, query: str, side, limit: int, with_code: bool) -> None:
        """Where does QUERY live? Checkpoints first, then entry points, types, functions and chapters."""
        from . import MapError, find, show
        _, repo, map_dir, _ = _locate(path, side)
        try:
            hits = find(map_dir, repo, query, limit=limit)
        except MapError as e:
            raise click.ClickException(str(e))
        if not hits:
            click.echo(f"nothing in the map matches {query!r}; search the code, then record what you find with "
                       "`parity map note`")
            return
        for h in hits:
            flag = "  [stale: code changed since recorded]" if h.stale else ""
            click.echo(f"{h.kind:<10} {h.file}:{h.lines}  {h.label}{flag}")
            if h.note:
                click.echo(f"{'':<10} {h.note}")
        if with_code:
            click.echo("")
            click.echo(show(repo, hits[0]))

    @map_group.command("note")
    @_path
    @click.argument("topic")
    @click.option("--at", "at", required=True, help="file:start-end, relative to the map root or the repo.")
    @click.option("--note", default="", help="One line: what is there and why it matters.")
    @click.option("--by", default="agent", show_default=True, help="Who recorded it (agent, a name, a tool).")
    @_side
    def note_cmd(path: Path, topic: str, at: str, note: str, by: str, side) -> None:
        """Record a checkpoint: TOPIC lives at --at. The next `find` for it is answered without searching."""
        from . import MapError, add_checkpoint
        _, repo, map_dir, _ = _locate(path, side)
        try:
            row = add_checkpoint(map_dir, repo, topic, at, note, by=by)
        except MapError as e:
            raise click.ClickException(str(e))
        click.echo(f"checkpoint {row['id']}: {row['topic']} -> {row['file']}:{row['lines']}")

    @map_group.command("show")
    @_path
    @_side
    def show_cmd(path: Path, side) -> None:
        """Print the index (what an agent reads first)."""
        _, _, map_dir, _ = _locate(path, side)
        idx = map_dir / "index.toon"
        if not idx.exists():
            raise click.ClickException(f"no agent map at {map_dir} (run `parity map build`)")
        click.echo(idx.read_text(), nl=False)
