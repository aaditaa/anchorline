import { safe } from "@/lib/db";
import { getAmendments, getCost, getHeader, getLedger, getSources, getTrades } from "@/lib/data";
import { pct, pctPlain, reasonLabel, usd, usdSigned, whenIST } from "@/lib/format";
export const dynamic = "force-dynamic";

/** Printable committee pack. Use the browser's Print → Save as PDF. */
export default async function Committee() {
  const [h, t, l, s, a, c] = await Promise.all([safe(getHeader, null as any), safe(getTrades, []), safe(getLedger, []), safe(getSources, []), safe(getAmendments, []), safe(getCost, null as any)]);
  const closed = t.data.filter((x) => x.status === "closed");
  const wins = closed.filter((x) => (x.pnl ?? 0) > 0).length;
  return (
    <main className="wrap" style={{ maxWidth: 900 }}>
      <div className="noprint" style={{ marginBottom: 12 }}><button className="btn" id="p">Print / save as PDF</button><script dangerouslySetInnerHTML={{ __html: `document.getElementById("p").onclick=()=>print()` }} /></div>
      <h1 style={{ marginBottom: 0 }}>Anchorline Capital — pilot committee pack</h1>
      <p className="subtle">Generated {whenIST(new Date())}. $100,000 paper account; prices are real, the money is not.</p>
      {h.data && <p>Equity <b>{usd(h.data.equity)}</b> ({usdSigned(h.data.toDate)}, {pct(h.data.toDatePct)} since start) · {h.data.completed} completed round trips of {h.data.target} targeted · {closed.length ? `win rate ${pctPlain(wins / closed.length, 0)}` : "no closed trades yet"} · rules v{h.data.rulesVersion}.</p>}
      <h2>Every trade and why</h2>
      {!t.data.length ? <p>No trades. A quiet pilot is an acceptable outcome (R6); {l.data.length} candidates were considered and declined.</p> : t.data.map((x) => (
        <section key={x.id} className="panel" style={{ marginBottom: 8 }}>
          <b>{x.symbol}</b> — {x.qty} @ {usd(x.entryPrice)} · {x.status === "open" ? "open" : `${usdSigned(x.pnl)} (${pct(x.pnlPct)}), ${reasonLabel(x.exitReason)}`}<br />
          News: {x.headline} {x.url && <span className="subtle">({x.url})</span>}<br />
          Source: {x.sourceName} ({x.sourceTier}), conviction {x.conviction?.toFixed(3)} · rules v{x.decisionRulesVersion ?? x.rulesVersion}<br />
          <span className="subtle">{x.rationale}</span>
        </section>
      ))}
      <h2>Rule amendments</h2>
      {!a.data.length ? <p>None.</p> : a.data.map((x) => <p key={x.id}>{whenIST(x.createdAt)} — {x.interpretation} {x.applied ? `(applied, v${x.version})` : "(not applied)"}</p>)}
      <h2>Sources</h2>
      <table><tbody>{s.data.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.tier}</td><td className="num">{x.weight.toFixed(3)}</td><td className="num">{x.closed} closed</td></tr>)}</tbody></table>
      <h2>Cost</h2>
      <p>{c.data ? `${usd(c.data.total, 4)} total — ${c.data.label}` : "unavailable"}</p>
      <p className="subtle">Limitations: IEX-only market data, paper fills assume no slippage, a five-day sample cannot establish skill.</p>
    </main>
  );
}
