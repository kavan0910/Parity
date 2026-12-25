"""Agent map: TOON codec, index build, lookup, checkpoints, graphify adapter, target repo integration."""
from __future__ import annotations

import os

import pytest
from click.testing import CliRunner

from parity_migrate import agentmap
from parity_migrate.agentmap import builder, graphify, lookup, toon
from parity_migrate.cli import main
from parity_migrate.graph import Evidence, Graph, Node

APP = '''from flask import Flask

app = Flask(__name__)


class LateFeePolicy:
    def fee_for(self, days_overdue):
        if days_overdue <= 0:
            return 0
        return min(days_overdue * 25, 1000)


def get_name(x):
    return x


@app.route("/loans/<int:loan_id>/fee")
def loan_fee(loan_id):
    policy = LateFeePolicy()
    return {"fee": policy.fee_for(loan_id)}
'''


@pytest.fixture
def repo(tmp_path, monkeypatch):
    monkeypatch.setenv("PARITY_GRAPHIFY", "0")          # deterministic: the tree-sitter path, no external tool
    r = tmp_path / "svc"
    (r / "app" / "billing").mkdir(parents=True)
    (r / "app" / "billing" / "fees.py").write_text(APP)
    (r / "app" / "util.py").write_text("def slugify(text):\n    return text.lower().replace(' ', '-')\n")
    (r / "README.md").write_text("# svc\n")
    return r


# ---- TOON ------------------------------------------------------------------

def test_toon_round_trip_and_quoting():
    doc = {"map": {"service": "svc", "built": "2026-12-04T10:00:00Z", "files": 3, "ok": True},
           "rows": [{"name": "a,b", "lines": "12-30", "n": 7, "note": ' lead', "q": 'say "hi"\n'},
                    {"name": "true", "lines": 5, "n": 0, "note": "", "q": "-x"}],
           "hubs": ["A", "B C"], "empty": []}
    text = toon.encode(doc, fields={"empty": ["id", "x"]})
    assert "rows[2]{name,lines,n,note,q}:" in text and "empty[0]{id,x}:" in text
    assert '  "a,b",12-30,7," lead","say \\"hi\\"\\n"' in text
    assert '"true"' in text and '"-x"' in text and 'built: "2026-12-04T10:00:00Z"' in text
    assert toon.decode(text) == doc


@pytest.mark.parametrize("bad", ["rows[2]{a,b}:\n  1,2\n", "rows[1]{a,b}:\n  1,2,3\n", "x[2]: 1\n",
                                 '  indented: 1\n', 'k: "open\n'])
def test_toon_rejects_malformed(bad):
    with pytest.raises(toon.ToonError):
        toon.decode(bad)


# ---- build -----------------------------------------------------------------

def test_build_index_has_exact_ranges_entries_and_chapters(repo):
    rep = agentmap.build_map(repo, agents_md=True)
    idx = toon.decode((repo / ".agent" / "index.toon").read_text())
    assert idx["map"]["root"] == "app/" and idx["map"]["source"] == "tree-sitter"
    assert "graphify" in rep.note
    types = {t["name"]: t for t in idx["types"]}
    assert types["LateFeePolicy"]["file"] == "billing/fees.py" and types["LateFeePolicy"]["lines"] == "6-10"
    fns = {f["name"]: f for f in idx["functions"]}
    assert fns["LateFeePolicy.fee_for"]["lines"] == "7-10"
    assert "get_name" not in fns and rep.omitted == 1            # short accessor left out, and said so
    assert idx["map"]["omitted"].startswith("1 ")
    [entry] = idx["entry"]
    assert entry["handler"] == "loan_fee" and entry["file"] == "billing/fees.py" and entry["lines"] == "18-20"
    assert {c["title"] for c in idx["chapters"]} == {"billing", "util"}
    assert (repo / ".agent" / "checkpoints.toon").exists()
    assert rep.index_tokens > 0 and rep.source_tokens > 0


def test_identical_rebuild_leaves_files_untouched(repo):
    agentmap.build_map(repo)
    idx = repo / ".agent" / "index.toon"
    before = idx.read_text()
    os.utime(idx, (1, 1))
    rep = agentmap.build_map(repo)
    assert idx.stat().st_mtime == 1 and idx.read_text() == before and not rep.changed_files
    (repo / "app" / "util.py").write_text("def slugify(text):\n    return text\n\n\ndef other():\n    pass\n")
    rep = agentmap.build_map(repo)
    assert rep.changed_files == ["app/util.py"] and "other" in idx.read_text()


def test_agents_md_section_is_idempotent_and_claude_md_respected(repo):
    (repo / "AGENTS.md").write_text("# House rules\n\nUse tabs.\n")
    agentmap.build_map(repo, agents_md=True)
    agentmap.build_map(repo, agents_md=True)
    text = (repo / "AGENTS.md").read_text()
    assert text.startswith("# House rules") and text.count(builder.AGENTS_START) == 1
    assert "checkpoints.toon" in text and (repo / "CLAUDE.md").read_text() == "@AGENTS.md\n"
    (repo / "CLAUDE.md").write_text("mine\n")
    agentmap.build_map(repo, agents_md=True)
    assert (repo / "CLAUDE.md").read_text() == "mine\n"


# ---- lookup and checkpoints --------------------------------------------------

def test_find_ranks_entries_types_and_functions(repo):
    agentmap.build_map(repo)
    hits = agentmap.find(repo / ".agent", repo, "late fee")
    assert hits[0].kind == "type" and hits[0].label == "LateFeePolicy" and hits[0].lines == "6-10"
    route = agentmap.find(repo / ".agent", repo, "/loans fee")
    assert any(h.kind == "entry" and h.lines == "18-20" for h in route)
    assert "def fee_for" in agentmap.show(repo, next(h for h in hits if h.label == "LateFeePolicy.fee_for"))


def test_checkpoint_recorded_found_first_then_stale(repo):
    md = repo / ".agent"
    agentmap.build_map(repo)
    row = agentmap.add_checkpoint(md, repo, "late fee cap", "billing/fees.py:8-10",
                                  "capped at 1000 cents; zero when not overdue; api_key=sk-live-123456789012345678")
    assert row["id"] == "K1" and row["file"] == "billing/fees.py" and row["lines"] == "8-10"
    assert "sk-live" not in (md / "checkpoints.toon").read_text()        # notes are redacted like all free text
    again = agentmap.add_checkpoint(md, repo, "Late fee cap", "/app/billing/fees.py:8-10", "updated")
    assert again["id"] == "K1" and len(agentmap.load_checkpoints(md)) == 1
    hit = agentmap.find(md, repo, "fee cap")[0]
    assert hit.kind == "checkpoint" and not hit.stale and hit.note == "updated"
    src = repo / "app" / "billing" / "fees.py"
    src.write_text(src.read_text().replace("1000", "1500"))
    assert agentmap.find(md, repo, "fee cap")[0].stale
    assert agentmap.build_map(repo).stale_checkpoints == ["K1"]


@pytest.mark.parametrize("at", ["nope.py:1-2", "billing/fees.py:30-40", "billing/fees.py:9-3"])
def test_checkpoint_rejects_bad_locations(repo, at):
    agentmap.build_map(repo)
    with pytest.raises(lookup.MapError):
        agentmap.add_checkpoint(repo / ".agent", repo, "x", at, "")


def test_seed_from_graph_replaces_only_analysis_rows(repo):
    md = repo / ".agent"
    agentmap.build_map(repo)
    agentmap.add_checkpoint(md, repo, "slug rule", "util.py:1-2", "lower-case, spaces to dashes")
    rule = Node(id="RULE-0001", type="business_rule", name="Late fee is capped",
                responsibility="Fees stop growing at 1000 cents",
                evidence=[Evidence(file="app/billing/fees.py", line_start=8, line_end=10, quote="min(")])
    bug = rule.model_copy(update={"id": "RULE-0002", "suspected_bug": True})
    graph = Graph(nodes=[rule, bug])
    assert agentmap.seed_from_graph(md, repo, graph) == 1
    assert agentmap.seed_from_graph(md, repo, graph) == 1                  # re-seed replaces, never duplicates
    rows = agentmap.load_checkpoints(md)
    assert [r["id"] for r in rows] == ["K1", "K-RULE-0001"]
    assert agentmap.find(md, repo, "late fee capped")[0].label == "Late fee is capped"


# ---- graphify adapter --------------------------------------------------------

GRAPH = {
    "graph": {"graphify_version": "9.9.9"},
    "nodes": [
        {"id": "f", "label": "fees.py", "source_file": "app/billing/fees.py", "source_location": "L1", "community": 4},
        {"id": "c", "label": "LateFeePolicy", "source_file": "app/billing/fees.py", "source_location": "L6",
         "community": 1},
        {"id": "m", "label": ".fee_for()", "source_file": "app/billing/fees.py", "source_location": "L7",
         "community": 1},
        {"id": "h", "label": "loan_fee", "source_file": "app/billing/fees.py", "source_location": "L18",
         "community": 1},
        {"id": "s", "label": "Slugger", "source_file": "app/util.py", "source_location": "L1", "community": 3},
        {"id": "r", "label": "Rate", "source_file": "app/billing/rates.py", "source_location": "L1", "community": 1},
        {"id": "x", "label": "slugify", "source_file": "app/util.py", "source_location": "L1", "community": 2},
    ],
    "links": [
        {"source": "f", "target": "c", "relation": "contains"},
        {"source": "c", "target": "m", "relation": "method"},
        {"source": "h", "target": "c", "relation": "references"},
        {"source": "h", "target": "m", "relation": "calls"},
        {"source": "c", "target": "s", "relation": "references"},
        {"source": "c", "target": "ghost", "relation": "calls"},
    ],
}


def test_parse_graph_degrees_communities_and_uses():
    g = graphify.parse_graph(GRAPH)
    assert g.version == "9.9.9"
    assert g.degree_at[("app/billing/fees.py", 6)] == 2                 # contains/method edges are not usage
    assert g.community_at[("app/billing/fees.py", 7)] == 1
    assert ("app/billing/fees.py", 1) not in g.label_at                 # the file node itself is skipped
    assert g.uses_at[("app/billing/fees.py", 6)] == ["Slugger"]
    assert g.file_community["app/billing/fees.py"] == 1


def test_build_uses_graphify_when_available(repo, monkeypatch):
    (repo / "app" / "billing" / "rates.py").write_text("class Rate:\n    cents = 25\n")
    monkeypatch.setattr(builder, "run_graphify", lambda r: (graphify.parse_graph(GRAPH), ""))
    rep = agentmap.build_map(repo)
    idx = toon.decode((repo / ".agent" / "index.toon").read_text())
    assert rep.source == "graphify 9.9.9 + tree-sitter" and "uses" in idx["types"][0]
    fee = next(f for f in idx["functions"] if f["name"] == "LateFeePolicy.fee_for")
    assert fee["refs"] == 1                                             # one call; the method edge is structure
    titles = [c["title"] for c in idx["chapters"]]
    assert "LateFeePolicy (billing)" in titles                          # community chapter titled by folder + hub
    assert "util" in titles                                             # a one-file community joins its folder


def test_graphify_env_has_no_credentials(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "x")
    monkeypatch.setenv("GITHUB_TOKEN", "x")
    monkeypatch.setenv("HOME_DIR_OK", "1")
    env = graphify._env()
    assert "ANTHROPIC_API_KEY" not in env and "GITHUB_TOKEN" not in env and env["HOME_DIR_OK"] == "1"


def test_missing_graphify_falls_back_with_a_note(repo, monkeypatch):
    monkeypatch.setenv("PARITY_GRAPHIFY", "0")
    assert graphify.find_graphify() is None
    res, note = graphify.run_graphify(repo)
    assert res is None and "graphify not installed" in note


# ---- CLI and pipeline integration ---------------------------------------------

def test_cli_build_find_note_show(repo):
    r = CliRunner()
    out = r.invoke(main, ["map", "build", str(repo)])
    assert out.exit_code == 0, out.output
    assert "entry points" in out.output and (repo / "AGENTS.md").exists()
    out = r.invoke(main, ["map", "note", str(repo), "fee cap", "--at", "billing/fees.py:8-10", "--note", "1000"])
    assert out.exit_code == 0 and "K1" in out.output
    out = r.invoke(main, ["map", "find", str(repo), "fee cap", "--code"])
    assert out.exit_code == 0 and out.output.startswith("checkpoint app/billing/fees.py:8-10")
    assert "min(days_overdue" in out.output
    assert r.invoke(main, ["map", "show", str(repo)]).output.startswith("map:")
    bad = r.invoke(main, ["map", "build", str(repo), "--side", "legacy"])
    assert bad.exit_code != 0


def test_extract_builds_the_legacy_map_and_hook_never_raises(tmp_path, repo, monkeypatch):
    from parity_migrate.pipeline import run_extract
    from parity_migrate.project import Project
    p = Project.init(tmp_path / "p.migration", str(repo))
    import shutil
    shutil.rmtree(p.code)
    shutil.copytree(repo, p.code)
    run_extract(p)
    assert (p.facts / "agentmap" / "index.toon").exists() and not (p.code / ".agent").exists()
    monkeypatch.setenv("PARITY_AGENTMAP", "0")
    shutil.rmtree(p.facts / "agentmap")
    run_extract(p)
    assert not (p.facts / "agentmap").exists()
    monkeypatch.delenv("PARITY_AGENTMAP")
    assert agentmap.hook("boom", lambda: 1 / 0) is None


def test_target_map_is_its_own_commit_and_stays_out_of_slice_diffs(tmp_path, repo):
    from parity_migrate.migrate import targetrepo
    from parity_migrate.migrate.paths import Phase2Layout
    from parity_migrate.project import Project
    p = Project.init(tmp_path / "p.migration", str(repo))
    targetrepo.init_repo(p)
    tc = Phase2Layout(p).target_code
    base = targetrepo.head(p)
    (tc / "svc.py").write_text(APP)
    targetrepo.commit_all(p, "SLICE-0001 iteration 1: code")
    rep = agentmap.build_target(p, use_graphify=False)
    assert rep and rep.types == 1
    log = targetrepo.git(tc, "log", "--format=%s").stdout.splitlines()
    assert log[0].startswith("agent map: ") and log[1].startswith("SLICE-0001")
    assert targetrepo.dirty_paths(p) == []
    d = targetrepo.diff(p, base)
    assert "b/svc.py" in d and "b/.agent/" not in d and "b/AGENTS.md" in d
    assert agentmap.build_target(p, use_graphify=False) and len(
        targetrepo.git(tc, "log", "--format=%s").stdout.splitlines()) == 3   # unchanged rebuild: no new commit
    (tc / "wip.py").write_text("x = 1\n")                                  # people's uncommitted work: hands off
    assert agentmap.build_target(p, use_graphify=False) is None


def test_automatic_builds_start_no_program_unless_opted_in(monkeypatch):
    # the offline pipeline promises no subprocesses: graphify runs from the pipeline hooks only on an explicit opt-in
    monkeypatch.delenv("PARITY_GRAPHIFY", raising=False)
    assert agentmap.auto_graphify() is False
    for off in ("0", "off", "false", ""):
        monkeypatch.setenv("PARITY_GRAPHIFY", off)
        assert agentmap.auto_graphify() is False
    for on in ("1", "/usr/local/bin/graphify"):
        monkeypatch.setenv("PARITY_GRAPHIFY", on)
        assert agentmap.auto_graphify() is True


@pytest.mark.parametrize("place", ["/../secret.txt", "../../secret.txt", "/link.txt"])
def test_map_never_reads_outside_the_repo(repo, place):
    """checkpoints.toon ships with a repo, so a hostile one must not make `find --code` print other files."""
    (repo.parent / "secret.txt").write_text("outside\n")
    (repo / "link.txt").symlink_to(repo.parent / "secret.txt")
    md = repo / ".agent"
    agentmap.build_map(repo)
    with pytest.raises(lookup.MapError):
        agentmap.add_checkpoint(md, repo, "x", f"{place}:1", "")
    row = {"id": "K1", "topic": "zebra", "file": place, "lines": 1, "sha": "0", "note": "", "by": "agent",
           "date": "2026-12-25"}
    (md / "checkpoints.toon").write_text(toon.encode({"checkpoints": [row]},
                                                     fields={"checkpoints": builder.CHECKPOINT_FIELDS}))
    r = CliRunner().invoke(main, ["map", "find", str(repo), "zebra", "--code"])
    assert r.exit_code == 0 and "stale" in r.output and "outside" not in r.output
