"use client";
import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CurvePoint, Marker } from "@/lib/data";

const fmt = (t: number) => new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
export default function EquityChart({ points, markers, height = 280 }: { points: CurvePoint[]; markers: Marker[]; height?: number }) {
  if (points.length < 2) return <div className="empty">The equity curve needs at least two portfolio snapshots. The engine records one every few minutes during the session.</div>;
  const near = (t: number) => points.reduce((b, p) => (Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b), points[0]);
  const col = { trade_open: "var(--accent)", trade_close: "var(--muted)", amendment: "var(--amber)" } as const;
  return (
    <div style={{ width: "100%", height }} role="img" aria-label="Equity curve rebased to 100 against SPY">
      <ResponsiveContainer>
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" />
          <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} scale="time" tickFormatter={(t) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" })} stroke="var(--muted)" fontSize={11} />
          <YAxis domain={["auto", "auto"]} stroke="var(--muted)" fontSize={11} width={44} tickFormatter={(v) => Number(v).toFixed(1)} />
          <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", fontSize: 12 }} labelFormatter={(t) => fmt(Number(t)) + " IST"} formatter={(v: any, n: any) => [Number(v).toFixed(2), n === "equity" ? "Portfolio (100 = start)" : "SPY (100 = start)"]} />
          <Line type="monotone" dataKey="spy" stroke="var(--muted)" strokeDasharray="4 3" dot={false} strokeWidth={1.5} connectNulls isAnimationActive={false} />
          <Line type="monotone" dataKey="equity" stroke="var(--accent)" dot={false} strokeWidth={2} isAnimationActive={false} />
          {markers.slice(-60).map((m, i) => { const p = near(m.t); return <ReferenceDot key={i} x={p.t} y={p.equity ?? 100} r={m.kind === "amendment" ? 5 : 3.5} fill={col[m.kind]} stroke="var(--bg)" ifOverflow="hidden" />; })}
        </LineChart>
      </ResponsiveContainer>
      <div className="subtle" style={{ marginTop: 4 }}>
        <span style={{ color: "var(--accent)" }}>●</span> trade opened · <span>●</span> closed · <span style={{ color: "var(--amber)" }}>●</span> rules amended · dashed = SPY
      </div>
    </div>
  );
}
