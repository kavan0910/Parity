import type { CSSProperties } from "react";

const v = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * Five illustrative scenes, one per migration step. They are decorative (aria-hidden): the same information is in the step text.
 * Animations run while the panel has the `on` class (the active step on wide screens) or sits inside a revealed `.in` block (small screens).
 */
export function StoryPanel({ n }: { n: 0 | 1 | 2 | 3 | 4 }) {
  return <div className="pn" data-n={n} aria-hidden="true">{PANELS[n]}</div>;
}

// x and y are the centre of each node, in percent of the card, so an edge can end exactly at a node
const NODES = [
  { id: "a", x: 26, y: 20, t: "GET /api/orders", k: "endpoint" },
  { id: "b", x: 26, y: 50, t: "orderService.js", k: "component" },
  { id: "c", x: 74, y: 20, t: "Order", k: "entity" },
  { id: "d", x: 74, y: 50, t: "Product", k: "entity" },
  { id: "e", x: 50, y: 80, t: "Bulk discount", k: "rule" },
];

const PANELS: Record<number, React.ReactNode> = {
  0: (
    <div className="pn-card">
      <div className="pn-bar"><span>knowledge graph · 39 nodes · 30 edges</span><b className="pn-live">reading</b></div>
      <svg viewBox="0 0 100 100" className="pn-graph" preserveAspectRatio="none">
        {([["a", "b"], ["b", "c"], ["b", "d"], ["b", "e"]] as const).map(([f, t], i) => {
          const A = NODES.find((x) => x.id === f)!, B = NODES.find((x) => x.id === t)!;
          return <line key={f + t} className="pn-edge" pathLength={1} style={v({ "--i": i })} x1={A.x} y1={A.y} x2={B.x} y2={B.y} />;
        })}
      </svg>
      {NODES.map((nd, i) => (
        <span key={nd.id} className={`pn-node k-${nd.k}`} style={v({ left: `${nd.x}%`, top: `${nd.y}%`, "--i": i })}>{nd.t}</span>
      ))}
      <p className="pn-cite"><i />orderService.js:12-19<em>cited, then checked against the file</em></p>
    </div>
  ),
  1: (
    <div className="pn-card">
      <div className="pn-bar"><span>approval</span><b>map v1</b></div>
      {[["RULE-0003", "Bulk discount over 10 items", "preserve"], ["Q-1", "Float discount is not rounded", "preserve"], ["Q-2", "Checkout answers 500 on success", "fix"]].map(([id, t, d], i) => (
        <div key={id} className={`pn-decide ${d === "fix" ? "flip" : ""}`} style={v({ "--i": i })}>
          <span className="id">{id}</span><span className="tx">{t}</span>
          <span className="seg"><i className={d === "fix" ? "sel first" : "sel"}>keep</i><i className={d === "fix" ? "second" : ""}>fix</i></span>
        </div>
      ))}
      <div className="pn-approve"><span>signed off by you</span><b>approve</b></div>
      <p className="pn-note">an approval goes stale if the evidence changes</p>
    </div>
  ),
  2: (
    <div className="pn-card">
      <div className="pn-bar"><span>SLICE-0003 · endpoint group</span><b className="pn-live">generating</b></div>
      <div className="pn-diff">
        {[["−", "@RequestMapping(value=\"/orders\", method=GET)", "−"], ["+", "@GetMapping(\"/orders\")", "+"], ["−", "import javax.servlet.http.HttpServletRequest;", "−"], ["+", "import jakarta.servlet.http.HttpServletRequest;", "+"], ["−", "List<Order> o = new ArrayList<Order>();", "−"], ["+", "var o = new ArrayList<Order>();", "+"]].map(([s, l], i) => (
          <div key={i} className={`ln ${s === "+" ? "add" : "del"}`} style={v({ "--i": i })}><b>{s}</b><code>{l}</code></div>
        ))}
      </div>
      <div className="pn-checks">{["codemod ran first: javax to jakarta", "built in a locked-down container", "tests ran with no network"].map((t, i) => <p key={t} style={v({ "--i": i })}>{t}</p>)}</div>
      <div className="pn-chips">{["0001", "0002", "0003", "0004"].map((c, i) => <span key={c} className={i < 2 ? "done" : i === 2 ? "run" : ""}>SLICE-{c}</span>)}</div>
    </div>
  ),
  3: (
    <div className="pn-card">
      <div className="pn-bar"><span>equivalence · legacy vs new</span><b>0 differences</b></div>
      <div className="pn-table">
        <div className="th"><span>recorded case</span><span>old</span><span>new</span><span /></div>
        {[["GET /api/orders", "200", "200"], ["POST /api/orders (empty cart)", "400", "400"], ["DELETE /api/products/999", "404", "404"]].map(([c, a, b], i) => (
          <div key={c} className="tr" style={v({ "--i": i })}><span className="c">{c}</span><span>{a}</span><span>{b}</span><span className="ok">✓</span></div>
        ))}
      </div>
      <div className="pn-fuzz">{Array.from({ length: 48 }, (_, k) => <i key={k} style={v({ "--k": k, "--h": 30 + ((k * 37) % 62) })} />)}</div>
      <p className="pn-note">the old app&apos;s own answers are the expected result</p>
    </div>
  ),
  4: (
    <div className="pn-card">
      <div className="pn-bar"><span>router · traffic</span><b className="pn-live">flipping</b></div>
      {[["SLICE-0001", "config", 1], ["SLICE-0002", "data", 1], ["SLICE-0003", "orders", 0.62], ["SLICE-0004", "bootstrap", 0.24]].map(([id, nm, w], i) => (
        <div key={id} className="pn-route" style={v({ "--i": i, "--w": w as number })}>
          <span className="id">{id}</span><span className="nm">{nm}</span>
          <span className="trk"><i /></span><span className="to"><s>legacy</s><b>new</b></span>
        </div>
      ))}
      <div className="pn-approve"><span>rollback is one command per slice</span><b>approved</b></div>
    </div>
  ),
};
