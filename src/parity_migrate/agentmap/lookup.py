"""Use the agent map: find where something lives, and record checkpoints so the next search is free.

A checkpoint is one answer an agent (or the analysis) already worked out: a topic, the file and lines that hold
it, a one-line note, and a hash of those lines when recorded. `find` searches checkpoints first, then the
index (entry points, types, functions, chapter keywords), and prints file:lines an agent can read directly.
When the code under a checkpoint changes, its hash no longer matches and `find` marks it stale instead of
pointing confidently at moved code.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from . import toon
from .builder import CHECKPOINT_FIELDS, CHECKPOINTS, INDEX, _words, resolve, sha_text

_AT = re.compile(r"^(?P<file>.+?)(?::(?P<a>\d+)(?:-(?P<b>\d+))?)?$")
NOTE_MAX = 300
ANALYSIS_BY = "analysis"


class MapError(Exception):
    pass


@dataclass
class Hit:
    kind: str           # checkpoint | entry | type | function | chapter
    label: str
    file: str           # repo-relative
    lines: str
    score: float
    note: str = ""
    stale: bool = False


def _lines(v) -> tuple[int, int]:
    s = str(v)
    a, _, b = s.partition("-")
    return int(a), int(b or a)


def _code(repo: Path, file: str, a: int, b: int) -> str | None:
    path = (Path(repo) / file).resolve()
    if not path.is_relative_to(Path(repo).resolve()):    # checkpoints ship with a repo: never read outside it
        return None
    try:
        rows = path.read_text(errors="ignore").splitlines()
    except OSError:
        return None
    if a < 1 or a > len(rows):
        return None
    return "\n".join(r.rstrip() for r in rows[a - 1:b])


def load_index(map_dir: Path) -> dict:
    try:
        return toon.decode((Path(map_dir) / INDEX).read_text())
    except OSError:
        raise MapError(f"no agent map at {map_dir} (run `parity map build`)") from None
    except toon.ToonError as e:
        raise MapError(f"agent map at {map_dir} is unreadable: {e}") from None


def load_checkpoints(map_dir: Path) -> list[dict]:
    try:
        return toon.decode((Path(map_dir) / CHECKPOINTS).read_text()).get("checkpoints", [])
    except OSError:
        return []
    except toon.ToonError as e:
        raise MapError(f"checkpoints at {map_dir} are unreadable: {e}") from None


def _save_checkpoints(map_dir: Path, rows: list[dict]) -> None:
    Path(map_dir).mkdir(parents=True, exist_ok=True)
    (Path(map_dir) / CHECKPOINTS).write_text(toon.encode({"checkpoints": rows},
                                                         fields={"checkpoints": CHECKPOINT_FIELDS}))


def _root(map_dir: Path) -> str:
    try:
        r = str(load_index(map_dir)["map"].get("root") or "/")
    except (MapError, KeyError, TypeError):
        return ""
    return "" if r == "/" else r


def _is_stale(repo: Path, root: str, row: dict) -> bool:
    try:
        a, b = _lines(row["lines"])
    except (KeyError, ValueError):
        return True
    code = _code(repo, resolve(str(row["file"]), root), a, b)
    return code is None or sha_text(code) != str(row.get("sha"))


def stale_checkpoints(map_dir: Path, repo: Path) -> list[str]:
    root = _root(map_dir)
    return [str(r.get("id")) for r in load_checkpoints(map_dir) if _is_stale(repo, root, r)]


def parse_at(at: str, repo: Path, root: str) -> tuple[str, int, int]:
    """'LoanService.java:40-58' (relative to map.root, the repo, or /repo-root) -> (repo path, a, b)."""
    m = _AT.match(at.strip())
    if not m:
        raise MapError(f"--at must look like path/to/File.ext:12-30, got {at!r}")
    f = m.group("file")
    cands = [f[1:]] if f.startswith("/") else ([root + f] if root else []) + [f]
    rel = next((c for c in cands if (Path(repo) / c).is_file()
                and (Path(repo) / c).resolve().is_relative_to(Path(repo).resolve())), None)
    if rel is None:
        raise MapError(f"{f}: no such file in {repo}")
    n = len((Path(repo) / rel).read_text(errors="ignore").splitlines())
    a = int(m.group("a") or 1)
    b = int(m.group("b") or (m.group("a") or n))
    if not 1 <= a <= b <= max(n, 1):
        raise MapError(f"{at}: lines must be within 1-{n}")
    return rel, a, b


def _disp(rel: str, root: str) -> str:
    return rel[len(root):] if root and rel.startswith(root) else ("/" + rel if root else rel)


def add_checkpoint(map_dir: Path, repo: Path, topic: str, at: str, note: str, by: str = "agent") -> dict:
    from ..ingest.secrets import redact_string
    topic, note = redact_string(topic.strip()), redact_string(note.strip())
    if not topic:
        raise MapError("a checkpoint needs a topic")
    root = _root(map_dir)
    rel, a, b = parse_at(at, repo, root)
    rows = load_checkpoints(map_dir)
    lines = a if a == b else f"{a}-{b}"
    for r in rows:                                 # same topic and place: update instead of duplicating
        if str(r.get("topic")).lower() == topic.lower() and resolve(str(r["file"]), root) == rel:
            r.update(lines=lines, sha=sha_text(_code(repo, rel, a, b) or ""), note=note[:NOTE_MAX], by=by,
                     date=date.today().isoformat())
            _save_checkpoints(map_dir, rows)
            return r
    n = max([int(m.group(1)) for r in rows if (m := re.fullmatch(r"K(\d+)", str(r.get("id"))))] or [0]) + 1
    row = {"id": f"K{n}", "topic": topic, "file": _disp(rel, root), "lines": lines,
           "sha": sha_text(_code(repo, rel, a, b) or ""), "note": note[:NOTE_MAX], "by": by,
           "date": date.today().isoformat()}
    rows.append(row)
    _save_checkpoints(map_dir, rows)
    return row


def seed_from_graph(map_dir: Path, repo: Path, graph) -> int:
    """Turn the analysis graph's evidenced business rules, jobs and integrations into checkpoints.

    Rows written by the analysis are replaced on every seed (ids K-RULE-0001 etc. stay stable); rows written by
    agents or people are never touched.
    """
    root = _root(map_dir)
    keep = [r for r in load_checkpoints(map_dir) if r.get("by") != ANALYSIS_BY]
    seeded = []
    for n in graph.nodes:
        if n.type not in ("business_rule", "job", "integration") or n.suspected_bug:
            continue
        ev = next((e for e in n.evidence if e.line_start), None)
        if ev is None or not (Path(repo) / ev.file).is_file():
            continue
        a, b = ev.line_start, ev.line_end or ev.line_start
        code = _code(repo, ev.file, a, b)
        if code is None:
            continue
        seeded.append({"id": f"K-{n.id}", "topic": n.name, "file": _disp(ev.file, root),
                       "lines": a if a == b else f"{a}-{b}", "sha": sha_text(code),
                       "note": (n.responsibility or n.type.replace("_", " "))[:NOTE_MAX], "by": ANALYSIS_BY,
                       "date": date.today().isoformat()})
    _save_checkpoints(map_dir, keep + seeded)
    return len(seeded)


def _score(query_words: list[str], query: str, *texts: str) -> float:
    raw = " ".join(t for t in texts if t)
    hay = raw.lower()
    if not hay:
        return 0.0
    words = set(_words(raw)) | set(re.findall(r"[a-z0-9_]+", hay))   # split camelCase before lowercasing
    s = sum(1.0 for w in query_words if w in words) + sum(0.5 for w in query_words if w not in words and w in hay)
    if query.lower() in hay:
        s += 1.5
    return s


def find(map_dir: Path, repo: Path, query: str, limit: int = 8) -> list[Hit]:
    idx = load_index(map_dir)
    root = str(idx.get("map", {}).get("root") or "/")
    root = "" if root == "/" else root
    qw = _words(query) or [w.lower() for w in re.findall(r"\w+", query)]
    if not qw:
        raise MapError("empty query")
    hits: list[Hit] = []
    for r in load_checkpoints(map_dir):
        s = _score(qw, query, str(r.get("topic")), str(r.get("note")))
        if s:
            hits.append(Hit("checkpoint", str(r.get("topic")), resolve(str(r["file"]), root), str(r["lines"]),
                            s * 2 + 1, note=str(r.get("note") or ""), stale=_is_stale(repo, root, r)))
    for r in idx.get("entry", []):
        s = _score(qw, query, str(r.get("route")), str(r.get("handler")))
        if s:
            hits.append(Hit("entry", f"{r['route']} -> {r.get('handler') or '?'}", resolve(str(r["file"]), root),
                            str(r["lines"]), s * 1.5))
    for kind, table in (("type", "types"), ("function", "functions")):
        for r in idx.get(table, []):
            s = _score(qw, query, str(r.get("name")))
            if s:
                bonus = 0.3 if kind == "type" else 0.0
                hits.append(Hit(kind, str(r["name"]), resolve(str(r["file"]), root), str(r["lines"]),
                                s + bonus + min(float(r.get("refs") or 0), 20) / 100))
    for r in idx.get("chapters", []):
        s = _score(qw, query, str(r.get("title")), str(r.get("keywords")))
        if s:
            first = str(r.get("files", "")).split(" ")[0]
            hits.append(Hit("chapter", f"{r['id']} {r['title']}: {r.get('files')}", resolve(first, root), "1",
                            s * 0.8))
    hits.sort(key=lambda h: (-h.score, h.kind != "checkpoint", h.file, h.lines))
    return hits[:limit]


def show(repo: Path, hit: Hit, max_lines: int = 80) -> str:
    a, b = _lines(hit.lines)
    code = _code(repo, hit.file, a, min(b, a + max_lines - 1)) or ""
    return "\n".join(f"{a + i:>5}  {ln}" for i, ln in enumerate(code.splitlines()))
