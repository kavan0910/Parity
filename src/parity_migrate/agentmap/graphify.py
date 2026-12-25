"""Optional graphify pass: the code graph (references, calls, imports) and its communities.

graphify (pip install graphifyy, https://github.com/Graphify-Labs/graphify) builds a code graph from tree-sitter
ASTs and clusters it into communities. The agent map uses it for the structure the per-file AST cannot see:
which symbols belong together (chapters), how connected each one is (hubs), and what each class uses.

Safety and cost, same stance as the rest of understanding:
* graphify runs on a temporary copy, so it never writes graphify-out/ or caches into the repository;
* only the local AST passes run (`update --no-cluster`, then `cluster-only --no-label --no-viz`), and the child
  process gets an environment without any *_API_KEY / *_TOKEN / *_SECRET variables, so no code or label is
  ever sent to a model provider by this step;
* it is optional: without graphify (or when it fails or times out) the map is built from Parity's own AST facts
  and says so in its `source` field.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tempfile
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

from ..extract.treesitter import SKIP_DIRS

TIMEOUT_S = 300
MAX_COPY_BYTES = 200 * 1024 * 1024
_SECRETISH = re.compile(r"(API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)", re.I)
_LOC = re.compile(r"L(\d+)")


@dataclass
class GraphifyResult:
    version: str
    # (file, line) of a symbol -> community id; file -> community of its most connected symbol
    community_at: dict[tuple[str, int], int] = field(default_factory=dict)
    file_community: dict[str, int] = field(default_factory=dict)
    degree_at: dict[tuple[str, int], int] = field(default_factory=dict)
    uses_at: dict[tuple[str, int], list[str]] = field(default_factory=dict)   # class -> classes it references
    label_at: dict[tuple[str, int], str] = field(default_factory=dict)        # "Book", ".checkout()"
    communities: int = 0


def find_graphify() -> str | None:
    if os.environ.get("PARITY_GRAPHIFY", "").lower() in ("0", "off", "false"):
        return None
    explicit = os.environ.get("PARITY_GRAPHIFY")
    if explicit and Path(explicit).is_file():
        return explicit
    return shutil.which("graphify")


def _env() -> dict[str, str]:
    return {k: v for k, v in os.environ.items() if not _SECRETISH.search(k)}


def _copy(src: Path, dst: Path) -> None:
    total = 0
    for dp, dns, fns in os.walk(src):
        dns[:] = [d for d in dns if d not in SKIP_DIRS and d not in (".agent", "graphify-out")]
        rel = Path(dp).relative_to(src)
        (dst / rel).mkdir(parents=True, exist_ok=True)
        for fn in fns:
            p = Path(dp, fn)
            if p.is_symlink() or not p.is_file():
                continue
            total += p.stat().st_size
            if total > MAX_COPY_BYTES:
                raise OSError(f"repository larger than {MAX_COPY_BYTES // 2**20} MB")
            shutil.copyfile(p, dst / rel / fn)


def run_graphify(repo: Path, exe: str | None = None) -> tuple[GraphifyResult | None, str]:
    """(result, note). result is None when graphify is missing or failed; note says why, for the report."""
    exe = exe or find_graphify()
    if not exe:
        return None, "graphify not installed (pip install graphifyy); chapters come from folders"
    with tempfile.TemporaryDirectory(prefix="parity-graphify-") as tmp:
        work = Path(tmp) / "repo"
        try:
            _copy(Path(repo), work)
            for argv in ([exe, "update", ".", "--no-cluster", "--force"],
                         [exe, "cluster-only", ".", "--no-label", "--no-viz"]):
                r = subprocess.run(argv, cwd=work, env=_env(), capture_output=True, text=True, timeout=TIMEOUT_S,
                                   stdin=subprocess.DEVNULL)
                if r.returncode != 0:
                    tail = (r.stderr or r.stdout).strip().splitlines()[-1:] or ["no output"]
                    return None, f"graphify failed ({' '.join(argv[1:2])}): {tail[0][:200]}"
            data = json.loads((work / "graphify-out" / "graph.json").read_text())
        except subprocess.TimeoutExpired:
            return None, f"graphify timed out after {TIMEOUT_S}s; chapters come from folders"
        except (OSError, ValueError) as e:
            return None, f"graphify unusable: {e}"
    return parse_graph(data), ""


def parse_graph(data: dict) -> GraphifyResult:
    """Read graphify's node-link graph.json defensively (its schema is versioned, fields may be missing)."""
    version = str((data.get("graph") or {}).get("graphify_version") or "?")
    nodes = {n.get("id"): n for n in data.get("nodes") or [] if isinstance(n, dict) and n.get("id")}
    links = data.get("links") or data.get("edges") or []
    deg: Counter = Counter()
    refs: dict[str, set[str]] = defaultdict(set)
    for ln in links:
        s, t = ln.get("source"), ln.get("target")
        if s not in nodes or t not in nodes:
            continue
        rel = ln.get("relation")
        if rel in ("contains", "method"):          # structure, not usage: would make every big file a hub
            continue
        deg[s] += 1
        deg[t] += 1
        if rel in ("references", "calls", "inherits", "implements") and nodes[t].get("source_file"):
            refs[s].add(t)

    res = GraphifyResult(version=version)
    best: dict[str, tuple[int, int]] = {}
    for nid, n in nodes.items():
        f, m = n.get("source_file") or "", _LOC.match(str(n.get("source_location") or ""))
        if not f or not m:
            continue
        key = (f, int(m.group(1)))
        if key[1] == 1 and str(n.get("label", "")).endswith(Path(f).name):
            continue                               # the file node itself
        res.label_at[key] = str(n.get("label", ""))
        com = n.get("community")
        if isinstance(com, int):
            res.community_at[key] = com
            if deg[nid] >= best.get(f, (-1, 0))[0]:
                best[f] = (deg[nid], com)
        res.degree_at[key] = deg[nid]
        if not str(n.get("label", "")).startswith("."):  # classes, not methods
            used = sorted({str(nodes[t].get("label")) for t in refs.get(nid, ()) if
                           nodes[t].get("source_file") != f and not str(nodes[t].get("label", "")).startswith(".")})
            if used:
                res.uses_at[key] = used
    res.file_community = {f: c for f, (_, c) in best.items()}
    res.communities = len(set(res.community_at.values()))
    return res
