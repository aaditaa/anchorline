import AnimatedNumber from "@/components/AnimatedNumber";
import LiveRefresh from "@/components/LiveRefresh";
import PortfolioChart from "@/components/PortfolioChart";
import Sidebar from "@/components/Sidebar";
import StatCard from "@/components/StatCard";
import StatusPill from "@/components/StatusPill";
import { safe } from "@/lib/db";
import { getCurve, getEquitySeries, getHeader, getTradeStats, INCEPTION, type Header } from "@/lib/data";
import { pct, pctPlain, usd, usdSigned } from "@/lib/format";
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
  const [h, series, st, curve] = await Promise.all([safe(getHeader, EMPTY), safe(getEquitySeries, []), safe(getTradeStats, { closed: 0, wins: 0, best: null as any }), safe(getCurve, { points: [], markers: [] })]);
  const H = h.data;
  const eq = series.data.map((p) => p.equity);
  return (
    <div className="shell">
      <LiveRefresh everyMs={30000} />
      <Sidebar />
      <main className="main">
        <div className="head"><div><h1>Overview</h1><div className="subtle">Paper account: prices are real, the money is not. Refreshes every 30 seconds.</div></div><StatusPill h={H} /></div>
        {h.error && <div className="err">Data temporarily unavailable.</div>}
        <div className="cards">
          <StatCard tone="purple" title="Portfolio" noteTop="Since start" note={pct(H.toDatePct)} label="Current value" value={<AnimatedNumber value={H.equity} kind="usd0" />} series={eq} />
          <StatCard tone="red" title="Trades" noteTop="Goal" note={`${H.target}`} label={st.data.closed ? `${pctPlain(st.data.wins / st.data.closed, 0)} profitable` : "Completed"} value={`${H.completed}`} />
          <StatCard tone="blue" title="Held now" noteTop="In cash" note={H.cash != null && H.equity ? pctPlain(H.cash / H.equity, 0) : "—"} label="Positions" value={`${H.openPositions}`} />
          <StatCard tone="orange" title="Today" noteTop="Day change" note={pct(H.dayChangePct)} label="Profit / loss" value={usdSigned(H.dayChange, 0)} />
        </div>
        <section className="panel"><p style={{ fontSize: 18, margin: 0 }}>{summary(H, st.data.wins, st.data.closed)}</p></section>
        <section className="panel"><PortfolioChart title="Value over time" points={curve.data.points} markers={[]} start={INCEPTION} height={280} /></section>
      </main>
    </div>
  );
}
