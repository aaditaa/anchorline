import { notFound } from "next/navigation";
import AnimatedNumber from "@/components/AnimatedNumber";
import EquityChart from "@/components/EquityChart";
import LiveRefresh from "@/components/LiveRefresh";
import { safe } from "@/lib/db";
import { getCurve, getFamilyByToken, getHeader, getTradedToday, getTrades, INCEPTION } from "@/lib/data";
import { pct, pnlClass, reasonLabel, usd, usdSigned, when } from "@/lib/format";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Family({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const fam = await safe(() => getFamilyByToken(token), null);
  if (fam.error) return <main className="wrap"><div className="err">We could not reach the data right now. Please try again shortly.</div></main>;
  if (!fam.data) notFound();
  const F = fam.data;
  const [h, curve, trades, today] = await Promise.all([safe(getHeader, null as any), safe(getCurve, { points: [], markers: [] }), safe(getTrades, []), safe(getTradedToday, { opened: 0, reasons: [], scored: 0 })]);
  const share = F.units / F.totalUnits;
  const nav = h.data?.equity != null ? h.data.equity * share : null;
  const cost = INCEPTION * share;
  const pnl = nav == null ? null : nav - cost;
  const scaled = { points: curve.data.points.map((p) => ({ ...p, equity: p.equity, spy: p.spy })), markers: curve.data.markers.filter((m) => m.kind !== "amendment") };
  const closed = trades.data.filter((t) => t.status === "closed").slice(0, 12);
  return (
    <>
      <LiveRefresh everyMs={60000} />
      <main className="wrap grid" style={{ maxWidth: 900 }}>
        <div><div className="brand">ANCHORLINE CAPITAL</div><div className="subtle">{F.name} · {(share * 100).toFixed(1)}% of the pilot · paper money, real prices</div></div>
        <section className="panel">
          <div className="subtle">Your share today</div>
          <div className="big"><AnimatedNumber value={nav} kind="usd0" /></div>
          <div className={`mono ${pnlClass(pnl)}`} style={{ fontSize: 20 }}>{usdSigned(pnl)} <span className="subtle">({nav == null ? "—" : pct(nav / cost - 1)}) since the start of the pilot</span></div>
          <div className="subtle" title="Share of the whole account in proportion to your units">Computed as your {F.units.toLocaleString()} of {F.totalUnits.toLocaleString()} units × account equity.</div>
        </section>
        <section className="panel"><h2><span>The pilot, against the market</span></h2><EquityChart points={scaled.points} markers={scaled.markers} height={220} /></section>
        <section className="panel"><h2><span>Today</span></h2>
          {today.data.opened > 0 ? <p>{today.data.opened} position(s) opened today.</p> : (
            <p><b>Nothing traded today, and here is why.</b> The system only trades when a specific news event clears its quality bar — and a day with no trades is an acceptable result. In the last 24 hours it reviewed {today.data.scored} candidate(s){today.data.reasons.length ? `; the main reasons it passed: ${today.data.reasons.map((r) => `${reasonLabel(r.reason)} (${r.n})`).join(", ")}.` : "."}</p>)}
        </section>
        <section className="panel"><h2><span>Recent completed trades</span></h2>
          {!closed.length ? <div className="empty">No trades have been completed yet.</div> : closed.map((t) => (
            <div key={t.id} style={{ borderTop: "1px solid var(--line)", padding: "8px 0" }}>
              <b className="mono">{t.symbol}</b> <span className={`mono ${pnlClass(t.pnl)}`}>{pct(t.pnlPct)}</span> <span className="subtle">· {when(t.closedAt)}</span>
              <div className="subtle">{t.headline}</div>
            </div>))}
        </section>
        <p className="subtle">This is a pilot on a simulated account. Past results of a five-day test do not predict future results.</p>
      </main>
    </>
  );
}
