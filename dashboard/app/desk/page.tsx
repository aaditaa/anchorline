import AnimatedNumber from "@/components/AnimatedNumber";
import CostChart from "@/components/CostChart";
import EquityChart from "@/components/EquityChart";
import LiveRefresh from "@/components/LiveRefresh";
import Panel from "@/components/Panel";
import StatusPill from "@/components/StatusPill";
import { safe } from "@/lib/db";
import { getAmendments, getCost, getCurve, getFunnel, getHeader, getLedger, getRiskEvents, getRules, getRuns, getSources, getTrades, type Header } from "@/lib/data";
import { ago, num, pct, pnlClass, usd, usdSigned, when, whenIST } from "@/lib/format";
import { AmendmentsPanel, Constraints, LedgerPanel, SourcesPanel, TradesPanel } from "./sections";

export const dynamic = "force-dynamic";
const EMPTY_H: Header = { equity: null, cash: null, asOf: null, dayChange: null, dayChangePct: null, toDate: null, toDatePct: null, openPositions: 0, completed: 0, opened: 0, target: 20, halted: false, marketOpen: null, lastHeartbeat: null, rulesVersion: 0, dryRun: null, sessionsRemaining: null, requiredPerSession: null, behindPace: null };

export default async function Desk() {
  const [h, curve, trades, ledger, sources, amend, cost, runs, risks, funnel, rules] = await Promise.all([
    safe(getHeader, EMPTY_H), safe(getCurve, { points: [], markers: [] }), safe(getTrades, []), safe(getLedger, []), safe(getSources, []),
    safe(getAmendments, []), safe(getCost, { byDay: [], kinds: [], total: 0, perDecision: null, pnl: 0, label: "", cumulative: [] }),
    safe(getRuns, []), safe(getRiskEvents, []), safe(getFunnel, { days: [], entered: 0, decisions: 0 }), safe(getRules, { values: {}, version: 0 }),
  ]);
  const H = h.data;
  return (
    <>
      <LiveRefresh />
      <header className="topbar">
        <div><span className="brand">ANCHORLINE</span> <span className="subtle">desk</span></div>
        <div className="stats">
          <div className="stat"><div className="k">Equity</div><div className="v"><AnimatedNumber value={H.equity} kind="usd2" /></div></div>
          <div className="stat" title="Versus the previous day's last snapshot"><div className="k">Day</div><div className={`v ${pnlClass(H.dayChange)}`}>{usdSigned(H.dayChange)} <span className="subtle">{pct(H.dayChangePct)}</span></div></div>
          <div className="stat"><div className="k">Since start</div><div className={`v ${pnlClass(H.toDate)}`}>{usdSigned(H.toDate)} <span className="subtle">{pct(H.toDatePct)}</span></div></div>
          <div className="stat" title="Completed round trips against the R5 target"><div className="k">Round trips</div><div className="v">{H.completed}/{H.target} <span className="subtle">{H.openPositions} open</span></div></div>
          <div className="stat"><div className="k">Rules</div><div className="v">v{H.rulesVersion}</div></div>
        </div>
        <div><StatusPill h={H} /> <span className="subtle" title="Last engine heartbeat">♥ {ago(H.lastHeartbeat)}</span></div>
      </header>
      <main className="wrap grid">
        {h.error && <div className="err">Header could not load: {h.error}. The database may be unreachable; nothing below is guessed.</div>}
        <Panel title="Equity vs SPY (both rebased to 100)" source="portfolio_snaps.equity ÷ $100,000, and SPY from the same snapshots. Markers come from trades and rule_amendments." error={curve.error}><EquityChart points={curve.data.points} markers={curve.data.markers} /></Panel>
        <div className="grid g2">
          <Constraints values={rules.data.values} trades={trades.data} equity={H.equity} cash={H.cash} />
          <Panel title="Pace to the 20-trade target" source="Engine heartbeat: sessions remaining from the Alpaca calendar; required = (target − opened) ÷ sessions.">
            <div className="mono" style={{ fontSize: 26 }}>{H.opened} / {H.target} <span className="subtle" style={{ fontSize: 13 }}>opened</span></div>
            <div className="bar" style={{ margin: "8px 0" }}><div style={{ width: `${Math.min(100, (H.opened / Math.max(H.target, 1)) * 100)}%` }} /></div>
            {H.sessionsRemaining == null ? <div className="subtle">Pacing appears after the first heartbeat.</div> : <div>{H.sessionsRemaining} session(s) left · needs <span className="mono">{H.requiredPerSession?.toFixed(1)}</span> per session {H.behindPace ? <span className="tag amb">behind pace — search widened, conviction bar unchanged</span> : <span className="tag ok">on pace</span>}</div>}
            <p className="subtle">R6: a trade without a good reason is worse than no trade. Missing the target is acceptable; lowering the bar is not.</p>
          </Panel>
        </div>
        <TradesPanel trades={trades.data} error={trades.error} />
        <div className="grid g2">
          <Panel title="Decision funnel" source="kv_state funnel:<date> counters written by each cycle, plus the decisions table." error={funnel.error}>
            {!funnel.data.days.length ? <div className="empty">No cycle has run yet.</div> : <div className="scroll"><table><thead><tr><th>Day</th>{Object.keys(funnel.data.days[0]).filter((k) => k !== "day").map((k) => <th key={k} className="num">{k.replace(/_/g, " ")}</th>)}</tr></thead><tbody>
              {funnel.data.days.map((d: any) => (<tr key={d.day}><td className="mono">{d.day}</td>{Object.keys(funnel.data.days[0]).filter((k) => k !== "day").map((k) => <td key={k} className="num">{num(d[k])}</td>)}</tr>))}
            </tbody></table></div>}
          </Panel>
          <LedgerPanel rows={ledger.data} error={ledger.error} />
        </div>
        <div className="grid g2"><SourcesPanel rows={sources.data} error={sources.error} /><AmendmentsPanel rows={amend.data} error={amend.error} version={H.rulesVersion} /></div>
        <div className="grid g2">
          <Panel id="cost" title="Cost" source="cost_events: every model call (tokens × configured price) plus prorated infrastructure. Prices are estimates in config." error={cost.error}>
            <CostChart data={cost.data.byDay} kinds={cost.data.kinds} />
            <p>Total <b className="mono">{usd(cost.data.total, 4)}</b> · per decision <b className="mono">{cost.data.perDecision == null ? "—" : usd(cost.data.perDecision, 4)}</b> · realised P&L <span className={`mono ${pnlClass(cost.data.pnl)}`}>{usdSigned(cost.data.pnl)}</span> · <i>{cost.data.label}</i></p>
          </Panel>
          <Panel id="ops" title="Operations log" source="runs (one row per job execution) and risk_events (guardian actions, pacing, unauthorised mail)." error={runs.error ?? risks.error}>
            <h3 className="subtle">Risk events</h3>
            {!risks.data.length ? <div className="empty">None recorded.</div> : <div className="scroll" style={{ maxHeight: 200, overflowY: "auto" }}><table><tbody>{risks.data.slice(0, 20).map((r) => (<tr key={r.id}><td className="subtle">{when(r.ts)}</td><td><span className="tag amb">{r.type}</span></td><td className="subtle">{JSON.stringify(r.detail).slice(0, 110)}</td></tr>))}</tbody></table></div>}
            <h3 className="subtle" style={{ marginTop: 10 }}>Recent jobs</h3>
            {!runs.data.length ? <div className="empty">No jobs have run yet.</div> : <div className="scroll" style={{ maxHeight: 240, overflowY: "auto" }}><table><tbody>{runs.data.slice(0, 30).map((r) => (<tr key={r.id}><td className="subtle">{whenIST(r.startedAt)}</td><td className="mono">{r.job}</td><td><span className={`tag ${r.status === "ok" || r.status === "success" ? "ok" : "bad"}`}>{r.status}</span></td><td className="num subtle">{r.durationMs == null ? "…" : `${(r.durationMs / 1000).toFixed(1)}s`}</td><td className="subtle">{r.error?.slice(0, 80)}</td></tr>))}</tbody></table></div>}
          </Panel>
        </div>
        <p className="subtle noprint">All times IST unless labelled ET. <a href="/desk/committee">Committee pack</a> · <a href="/overview">Overview</a> · press Ctrl/⌘-K.</p>
      </main>
    </>
  );
}
