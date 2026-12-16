import AnimatedNumber from "@/components/AnimatedNumber";
import LiveRefresh from "@/components/LiveRefresh";
import Spark from "@/components/Spark";
import StatusPill from "@/components/StatusPill";
import { safe } from "@/lib/db";
import { getEquitySeries, getHeader, getTradeStats, INCEPTION, type Header } from "@/lib/data";
import { pct, pctPlain, pnlClass, usd, usdSigned } from "@/lib/format";
export const dynamic = "force-dynamic";
const EMPTY: Header = { equity: null, cash: null, asOf: null, dayChange: null, dayChangePct: null, toDate: null, toDatePct: null, openPositions: 0, completed: 0, opened: 0, target: 20, halted: false, marketOpen: null, lastHeartbeat: null, rulesVersion: 0, dryRun: null, sessionsRemaining: null, requiredPerSession: null, behindPace: null };

/** Deterministic sentence. No model is involved, so no number in it can be invented. */
function summary(h: Header, wins: number, closed: number) {
  if (h.equity == null) return "No data has reached the dashboard yet.";
  const dir = (h.toDate ?? 0) >= 0 ? "ahead of" : "behind";
  const t = `The portfolio is ${usd(Math.abs(h.toDate ?? 0), 0)} ${dir} its ${usd(INCEPTION, 0)} start (${pct(h.toDatePct)}). `;
  const trades = closed ? `${closed} trade${closed === 1 ? "" : "s"} completed, ${wins} profitable. ` : "No trades have completed yet. ";
  return t + trades + (h.halted ? "Trading is currently halted. " : h.openPositions ? `${h.openPositions} position${h.openPositions === 1 ? "" : "s"} open. ` : "Nothing is held right now. ");
}

export default async function Overview() {
  const [h, series, st] = await Promise.all([safe(getHeader, EMPTY), safe(getEquitySeries, []), safe(getTradeStats, { closed: 0, wins: 0, best: null as any })]);
  const H = h.data;
  return (
    <>
      <LiveRefresh everyMs={30000} />
      <main className="wrap grid" style={{ maxWidth: 1000, minHeight: "100vh", alignContent: "center", gap: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span className="brand">ANCHORLINE CAPITAL</span><StatusPill h={H} /></div>
        {h.error && <div className="err">Data temporarily unavailable.</div>}
        <div><div className="subtle">Portfolio value</div><div className="big"><AnimatedNumber value={H.equity} kind="usd0" /></div>
          <div className={`mono ${pnlClass(H.toDate)}`} style={{ fontSize: 24 }}>{usdSigned(H.toDate, 0)} <span className="subtle">{pct(H.toDatePct)} since start</span></div></div>
        <Spark values={series.data.map((p) => p.equity)} width={900} height={70} />
        <div className="grid g3">
          <div className="panel"><div className="subtle">Today</div><div className={`mono ${pnlClass(H.dayChange)}`} style={{ fontSize: 28 }}>{usdSigned(H.dayChange, 0)}</div><div className="subtle">{pct(H.dayChangePct)}</div></div>
          <div className="panel"><div className="subtle">Trades completed</div><div className="mono" style={{ fontSize: 28 }}>{H.completed}<span className="subtle"> / {H.target} goal</span></div><div className="subtle">{st.data.closed ? `${pctPlain(st.data.wins / st.data.closed, 0)} profitable` : "none yet"}</div></div>
          <div className="panel"><div className="subtle">Currently held</div><div className="mono" style={{ fontSize: 28 }}>{H.openPositions} <span className="subtle">position{H.openPositions === 1 ? "" : "s"}</span></div><div className="subtle">{H.cash != null && H.equity ? `${pctPlain(H.cash / H.equity, 0)} in cash` : ""}</div></div>
        </div>
        <p style={{ fontSize: 18, maxWidth: 760 }}>{summary(H, st.data.wins, st.data.closed)}</p>
        <p className="subtle">Paper account: prices are real, the money is not. Refreshes every 30 seconds.</p>
      </main>
    </>
  );
}
