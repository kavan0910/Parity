"""Build the agent map of a repository: a book-style index an agent reads once, then jumps straight to code.

    <map dir>/index.toon         chapters, entry points, hubs, types and functions with exact file:lines
    <map dir>/checkpoints.toon   answers already worked out (kept across rebuilds; see lookup.py)
    <map dir>/manifest.toon      file hashes at build time: what changed since, which checkpoints went stale

The map dir is <repo>/.agent for a repo the map ships with (the generated service, any plain repo) and
<project>/facts/agentmap for the legacy copy (code/ is a read-only snapshot and the user's repository is never
changed). Everything is derived from static facts: tree-sitter AST (exact line ranges), the route extractors
(entry points), and, when installed, graphify's code graph (chapters, hubs, what each class uses).
Nothing in the repository is executed and nothing is sent to a model.
"""
from __future__ import annotations

import hashlib
import os
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from ..extract.treesitter import SKIP_DIRS, AstFacts, extract_ast
from . import toon
from .graphify import GraphifyResult, run_graphify

MAP_DIR = ".agent"
INDEX, CHECKPOINTS, MANIFEST = "index.toon", "checkpoints.toon", "manifest.toon"
CHECKPOINT_FIELDS = ["id", "topic", "file", "lines", "sha", "note", "by", "date"]
MAX_SYMBOLS = 2500
MAX_HASH_BYTES = 2 * 1024 * 1024
MAX_FILES = 20000
_ACCESSOR = re.compile(r"^(get|set|is|has)[A-Z_]")
_WORD = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
_SPLIT = re.compile(r"[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+")
_STOP = frozenset("""get set is has to from the a an of and or for with by in on new init main test tests impl
    default base abstract util utils helper helpers handle handler run do make create build value values data
    java py ts js go cs index self this cls args kwargs str int bool list dict none app""".split())
AGENTS_START, AGENTS_END = "<!-- parity:agentmap -->", "<!-- /parity:agentmap -->"


@dataclass
class MapReport:
    map_dir: Path
    files: int = 0
    types: int = 0
    functions: int = 0
    entries: int = 0
    chapters: int = 0
    source: str = ""
    note: str = ""
    omitted: int = 0
    index_tokens: int = 0
    source_tokens: int = 0
    changed_files: list[str] = field(default_factory=list)
    stale_checkpoints: list[str] = field(default_factory=list)


def sha_text(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:10]


def walk(repo: Path) -> list[str]:
    out = []
    for dp, dns, fns in os.walk(repo):
        dns[:] = sorted(d for d in dns if d not in SKIP_DIRS and d not in (MAP_DIR, "graphify-out")
                        and not (d.startswith(".") and d not in (".github",)))
        for fn in sorted(fns):
            p = Path(dp, fn)
            if not p.is_symlink():
                out.append(p.relative_to(repo).as_posix())
            if len(out) >= MAX_FILES:
                return out
    return out


def _read(p: Path) -> str | None:
    try:
        return None if p.stat().st_size > MAX_HASH_BYTES else p.read_text(errors="ignore")
    except OSError:
        return None


def _root(paths: list[str]) -> str:
    """Longest shared folder of the code files, written once as map.root so rows stay short."""
    dirs = [p.rsplit("/", 1)[0] if "/" in p else "" for p in paths]
    if not dirs or "" in dirs:
        return ""
    common = os.path.commonpath(dirs)
    return common + "/" if common not in ("", ".") else ""


def _lines(a: int, b: int) -> str | int:
    return a if a == b else f"{a}-{b}"


def _words(name: str) -> list[str]:
    return [w.lower() for w in _SPLIT.findall(name.replace("_", " ")) if len(w) > 2 and w.lower() not in _STOP]


@dataclass
class _Sym:
    name: str
    kind: str
    file: str
    a: int
    b: int
    refs: int | None = None
    uses: list[str] = field(default_factory=list)
    com: int | None = None


def _symbols(ast: AstFacts) -> tuple[list[_Sym], int]:
    out, omitted = [], 0
    for f in ast.files:
        for c in f.classes:
            out.append(_Sym(c.name, c.kind, f.path, c.start_line, c.end_line))
        for fn in f.functions:
            short = fn.name
            if _ACCESSOR.match(short) and fn.end_line - fn.start_line <= 3:
                omitted += 1
                continue
            out.append(_Sym(fn.qualified_name or short, "method" if "." in (fn.qualified_name or "") else "fn",
                            f.path, fn.start_line, fn.end_line))
    return out, omitted


def _attach_graphify(syms: list[_Sym], g: GraphifyResult) -> None:
    by_file: dict[str, list[tuple[int, str]]] = defaultdict(list)
    for (f, line), label in g.label_at.items():
        by_file[f].append((line, label))
    for s in syms:
        short = s.name.rsplit(".", 1)[-1]
        want = short if s.kind not in ("method", "fn") else f".{short}()"
        cands = [ln for ln, lab in by_file.get(s.file, ()) if lab == want and s.a <= ln <= s.b]
        if not cands:
            continue
        key = (s.file, min(cands, key=lambda ln: ln - s.a))
        s.refs = g.degree_at.get(key)
        s.com = g.community_at.get(key)
        s.uses = g.uses_at.get(key, [])


def _mention_refs(repo: Path, syms: list[_Sym], code_files: list[str]) -> None:
    """Fallback hub score without graphify: how many other files mention each type by name."""
    names = {s.name for s in syms if s.kind not in ("method", "fn")}
    if not names or len(code_files) > 5000:
        return
    seen_in: dict[str, set[str]] = defaultdict(set)
    for f in code_files:
        text = _read(repo / f)
        if text is None:
            continue
        for w in names & set(_WORD.findall(text)):
            seen_in[w].add(f)
    for s in syms:
        if s.kind not in ("method", "fn"):
            s.refs = len(seen_in.get(s.name, set()) - {s.file})


def _entries(repo: Path, files: list[str], syms: list[_Sym]) -> list[tuple[str, str, int, int, str]]:
    from ..pipeline import _routes
    funcs = defaultdict(list)
    for s in syms:
        if s.kind in ("method", "fn"):
            funcs[s.file].append(s)
    out = []
    for r in _routes(repo, files):
        if not r.file or not r.line:
            continue
        cands = [s for s in funcs.get(r.file, ()) if s.a <= r.line <= s.b or 0 <= s.a - r.line <= 6]
        h = min(cands, key=lambda s: (s.b - s.a) if s.a <= r.line <= s.b else 10_000 + s.a - r.line) if cands else None
        out.append((r.name, r.file, h.a if h else r.line, h.b if h else r.line, h.name if h else ""))
    return sorted(set(out), key=lambda e: (e[1], e[2]))


def _chapters(code_files: list[str], syms: list[_Sym], g: GraphifyResult | None, root: str
              ) -> tuple[dict[str, str], list[dict]]:
    """file -> chapter id, and the chapter rows. graphify communities when present, else top folders."""
    def folder(f: str) -> str:
        rest = f[len(root):] if f.startswith(root) else f
        return rest.split("/", 1)[0] if "/" in rest else "."

    groups: dict[str, list[str]] = defaultdict(list)
    size = Counter(g.file_community[f] for f in code_files if f in g.file_community) if g else Counter()
    for f in code_files:                       # one-file communities say nothing: they join their folder's chapter
        com = g.file_community.get(f) if g else None
        groups[f"g{com}" if com is not None and size[com] > 1 else folder(f)].append(f)
    ordered = sorted(groups.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    file_ch, rows = {}, []
    by_file = defaultdict(list)
    for s in syms:
        by_file[s.file].append(s)
    for i, (key, fs) in enumerate(ordered, 1):
        cid = f"C{i}"
        members = [s for f in fs for s in by_file[f]]
        types = sorted((s for s in members if s.kind not in ("method", "fn") and not s.name.startswith("_")),
                       key=lambda s: -(s.refs or 0))
        shared = os.path.commonpath([_disp(f, root).lstrip("/").rsplit("/", 1)[0] if "/" in _disp(f, root).lstrip("/")
                                     else "" for f in fs]) if fs else ""
        if key.startswith("g"):
            hub = types[0].name if types else Path(fs[0]).stem
            title = f"{hub} ({shared})" if shared else hub
        else:
            title = key if key != "." else (types[0].name if types else Path(fs[0]).stem)
        words = Counter(w for s in members for w in _words(s.name.rsplit(".", 1)[-1]))
        words.update({w: 2 for f in fs for w in _words(Path(f).stem)})
        rows.append({"id": cid, "title": title, "keywords": " ".join(w for w, _ in words.most_common(6)),
                     "files": " ".join(_disp(f, root) for f in fs[:40]) + (f" +{len(fs) - 40}" if len(fs) > 40 else "")})
        for f in fs:
            file_ch[f] = cid
    return file_ch, rows


def _disp(path: str, root: str) -> str:
    return path[len(root):] if root and path.startswith(root) else ("/" + path if root else path)


def resolve(path: str, root: str) -> str:
    """Inverse of _disp: a path as written in the map -> repo-relative path."""
    if path.startswith("/"):
        return path[1:]
    return root + path if root else path


def manifest(repo: Path, files: list[str]) -> dict[str, tuple[str, int]]:
    out = {}
    for f in files:
        text = _read(repo / f)
        if text is not None:
            out[f] = (sha_text(text), text.count("\n") + 1)
    return out


def _load_manifest(map_dir: Path) -> dict[str, str]:
    try:
        rows = toon.decode((map_dir / MANIFEST).read_text()).get("files", [])
        return {r["path"]: str(r["sha"]) for r in rows}
    except (OSError, toon.ToonError, KeyError, TypeError):
        return {}


def build_map(repo: Path, map_dir: Path | None = None, *, name: str | None = None, use_graphify: bool = True,
              ast: AstFacts | None = None, agents_md: bool = False) -> MapReport:
    repo = Path(repo).resolve()
    map_dir = Path(map_dir) if map_dir else repo / MAP_DIR
    rep = MapReport(map_dir=map_dir)
    if agents_md:                                  # first, so the manifest below already includes it
        write_agents_md(repo, map_dir)
    files = walk(repo)
    ast = ast or extract_ast(repo)
    code_files = [f.path for f in ast.files]
    syms, rep.omitted = _symbols(ast)

    g, note = (run_graphify(repo) if use_graphify else (None, "graphify skipped (--no-graphify)"))
    if g:
        _attach_graphify(syms, g)
        rep.source = f"graphify {g.version} + tree-sitter"
    else:
        _mention_refs(repo, syms, code_files)
        rep.source = "tree-sitter"
    rep.note = note

    root = _root(code_files)
    file_ch, chapters = _chapters(code_files, syms, g, root)
    entries = _entries(repo, files, syms)
    types = [s for s in syms if s.kind not in ("method", "fn")]
    funcs = [s for s in syms if s.kind in ("method", "fn")]
    if len(syms) > MAX_SYMBOLS:                     # keep every type; trim the least connected functions
        keep = max(0, MAX_SYMBOLS - len(types))
        rep.omitted += len(funcs) - keep
        funcs = sorted(funcs, key=lambda s: -(s.refs or 0))[:keep]
        funcs.sort(key=lambda s: (s.file, s.a))
    hubs = [s.name for s in sorted(types, key=lambda s: -(s.refs or 0)) if (s.refs or 0) > 0][:10]

    langs = ", ".join(f"{k} {v}" for k, v in sorted(ast.languages.items(), key=lambda kv: -kv[1]))
    head = {"service": name or repo.name,
            "about": "Book index for agents. Grep this file for a word, then open only the file and lines it "
                     "gives. Paths are relative to root; a leading / means the repo root. Check "
                     "checkpoints.toon first: it holds answers already found.",
            "root": root or "/", "source": rep.source,
            "built": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "files": len(files), "langs": langs}
    if rep.omitted:
        head["omitted"] = f"{rep.omitted} short accessors or low-traffic functions; grep the code for those"
    doc: dict = {"map": head,
                 "chapters": chapters,
                 "entry": [{"route": r, "file": _disp(f, root), "lines": _lines(a, b), "handler": h}
                           for r, f, a, b, h in entries],
                 "hubs": hubs}
    type_fields = ["name", "kind", "file", "lines", "ch", "refs"] + (["uses"] if g else [])
    doc["types"] = [{"name": s.name, "kind": s.kind, "file": _disp(s.file, root), "lines": _lines(s.a, s.b),
                     "ch": file_ch.get(s.file, ""), "refs": s.refs if s.refs is not None else 0,
                     "uses": " ".join(s.uses[:8])} for s in types]
    fn_fields = ["name", "file", "lines", "ch"] + (["refs"] if g else [])
    doc["functions"] = [{"name": s.name, "file": _disp(s.file, root), "lines": _lines(s.a, s.b),
                         "ch": file_ch.get(s.file, ""), "refs": s.refs or 0} for s in funcs]
    text = toon.encode(doc, fields={"chapters": ["id", "title", "keywords", "files"],
                                    "entry": ["route", "file", "lines", "handler"],
                                    "types": type_fields, "functions": fn_fields})

    old = _load_manifest(map_dir)
    man = manifest(repo, files)
    if old:
        rep.changed_files = sorted(f for f in set(old) | set(man) if old.get(f) != (man.get(f) or ("",))[0])
    map_dir.mkdir(parents=True, exist_ok=True)
    unchanged = _same_but_time(map_dir / INDEX, text) and not rep.changed_files
    if not unchanged:                               # an identical rebuild leaves the files (and git) untouched
        (map_dir / INDEX).write_text(text)
    if not unchanged or not (map_dir / MANIFEST).exists():
        (map_dir / MANIFEST).write_text(toon.encode(
            {"manifest": {"root": root or "/", "built": head["built"]},
             "files": [{"path": f, "sha": sha, "lines": n} for f, (sha, n) in sorted(man.items())]},
            fields={"files": ["path", "sha", "lines"]}))
    if not (map_dir / CHECKPOINTS).exists():
        (map_dir / CHECKPOINTS).write_text(toon.encode({"checkpoints": []}, fields={"checkpoints": CHECKPOINT_FIELDS}))
    from .lookup import stale_checkpoints
    rep.stale_checkpoints = stale_checkpoints(map_dir, repo)

    rep.files, rep.types, rep.functions = len(files), len(types), len(funcs)
    rep.entries, rep.chapters = len(entries), len(chapters)
    rep.index_tokens = len(text) // 4
    rep.source_tokens = sum(n for n in (_size(repo / f) for f in code_files)) // 4
    return rep


def _same_but_time(path: Path, text: str) -> bool:
    try:
        cur = path.read_text()
    except OSError:
        return False
    strip = lambda t: re.sub(r"(?m)^  built: .*$", "", t)  # noqa: E731
    return strip(cur) == strip(text)


def _size(p: Path) -> int:
    try:
        return p.stat().st_size
    except OSError:
        return 0


def agents_section(map_rel: str) -> str:
    return f"""{AGENTS_START}
## Finding your way around (agent map)

This repository ships an index for coding agents in `{map_rel}/`, in TOON (a compact, line-per-row table format).
Use it before opening files; it costs a few hundred tokens instead of reading the tree.

1. `{map_rel}/checkpoints.toon`: answers already worked out (topic, file, lines, note). Check it first. A row
   whose code changed since it was recorded is reported as stale by `parity map find`; re-verify those.
2. `grep -n -i "<word>" {map_rel}/index.toon`: every row is self-contained (`name,kind,file,lines,...`), so the
   grep hit tells you exactly which lines to read. Paths are relative to `map.root`; a leading `/` means the
   repo root. `chapters` groups the code by feature, `entry` maps each route to its handler, `hubs` are the
   most connected types.
3. Read only the lines the index gives. When you work out something non-obvious, record it so the next
   session skips the search: `parity map note . "<topic>" --at <file>:<a>-<b> --note "<one line>"`
   (or append a row to the checkpoints table by hand).

Rebuild after large changes: `parity map build .`
{AGENTS_END}
"""


def write_agents_md(repo: Path, map_dir: Path) -> None:
    """Insert or replace the marked section in AGENTS.md; point CLAUDE.md at it when there is none."""
    rel = os.path.relpath(map_dir, repo)
    path = repo / "AGENTS.md"
    section = agents_section(rel)
    cur = path.read_text() if path.exists() else ""
    if AGENTS_START in cur and AGENTS_END in cur:
        head, _, rest = cur.partition(AGENTS_START)
        _, _, tail = rest.partition(AGENTS_END)
        new = head + section.rstrip("\n") + tail
    else:
        new = (cur.rstrip("\n") + "\n\n" if cur.strip() else "# Agent guide\n\n") + section
    if new != cur:
        path.write_text(new)
    claude = repo / "CLAUDE.md"
    if not claude.exists():
        claude.write_text("@AGENTS.md\n")
