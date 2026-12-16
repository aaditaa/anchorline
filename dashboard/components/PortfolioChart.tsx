"use client";
import { useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CurvePoint, Marker } from "@/lib/data";

const RANGES = [["1D", 1], ["5D", 5], ["All", 0]] as const;
const IST = "Asia/Kolkata";
const money = (v: number) => "$" + Math.round(v).toLocaleString("en-US");
const stamp = (t: number) => new Date(t).toLocaleString("en-GB", { timeZone: IST, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) + " IST";

function Tip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const eq = payload.find((p: any) => p.dataKey === "value"), spy = payload.find((p: any) => p.dataKey === "bench");
  return <div className="tip">{stamp(Number(label))}<b>{eq ? money(eq.value) : "—"}</b>{spy ? <span>SPY: {money(spy.value)}</span> : null}</div>;
}

/** `points` are rebased to 100 at the start; `start` is the dollar amount that 100 stands for. */
export default function PortfolioChart({ title, points, markers, start, height = 300 }: { title: string; points: CurvePoint[]; markers: Marker[]; start: number; height?: number }) {
  const [days, setDays] = useState<number>(0);
  const last = points.length ? points[points.length - 1].t : 0;
  const data = points.filter((p) => !days || p.t >= last - days * 86400000)
    .map((p) => ({ t: p.t, value: p.equity == null ? null : (p.equity / 100) * start, bench: p.spy == null ? null : (p.spy / 100) * start }));
  const near = (t: number) => data.reduce((b, p) => (Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b), data[0]);
  const col = { trade_open: "#4a12f0", trade_close: "#6f717b", amendment: "#eb8a00" } as const;
  const span = data.length ? data[data.length - 1].t - data[0].t : 0;
  const byTime = span <= 36 * 3600000;
  const tick = (t: number) => new Date(t).toLocaleString("en-GB", byTime ? { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: false } : { timeZone: IST, day: "2-digit", month: "short" });
  const dayOf = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: IST });
  const dayTicks = byTime ? undefined : data.filter((p, i) => i > 0 && dayOf(p.t) !== dayOf(data[i - 1].t)).map((p) => p.t);
  return (
    <>
      <h2><span>{title}</span><span className="tabs">{RANGES.map(([l, d]) => <button type="button" key={l} className={days === d ? "on" : ""} aria-pressed={days === d} onClick={() => setDays(d)}>{l}</button>)}</span></h2>
      {data.length < 2 ? <div className="blank" style={{ height }}><span>No line yet. The engine records the portfolio every few minutes while the US market is open (from 20:00 IST).</span></div> : (
        <div style={{ width: "100%", height }} role="img" aria-label={`${title}, in dollars, against SPY`}>
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
              <defs><linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart)" stopOpacity={0.22} /><stop offset="100%" stopColor="var(--chart)" stopOpacity={0.01} /></linearGradient></defs>
              <CartesianGrid stroke="var(--line)" />
              <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} scale="time" ticks={dayTicks} tickFormatter={tick} stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} minTickGap={30} />
              <YAxis orientation="right" domain={["auto", "auto"]} stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} width={72} tickFormatter={money} />
              <Tooltip content={<Tip />} cursor={{ stroke: "var(--chart)", strokeDasharray: "3 3" }} />
              <Area type="linear" dataKey="value" stroke="var(--chart)" strokeWidth={2} fill="url(#pf)" isAnimationActive={false} dot={false} activeDot={{ r: 5, fill: "var(--chart)", stroke: "var(--panel)", strokeWidth: 2 }} />
              <Line type="linear" dataKey="bench" stroke="var(--muted)" strokeDasharray="4 3" strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} />
              {markers.filter((m) => m.t >= data[0].t).slice(-60).map((m, i) => { const p = near(m.t); return <ReferenceDot key={i} x={p.t} y={p.value ?? start} r={4.5} fill={col[m.kind]} stroke="var(--panel)" strokeWidth={2} ifOverflow="hidden" />; })}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="legend"><span><i style={{ background: "var(--chart)" }} />Portfolio</span><span>┄ Same money in SPY</span><span><i style={{ background: "#4a12f0" }} />Trade opened</span><span><i style={{ background: "#6f717b" }} />Closed</span>{markers.some((m) => m.kind === "amendment") && <span><i style={{ background: "#eb8a00" }} />Rules changed</span>}</div>
    </>
  );
}
