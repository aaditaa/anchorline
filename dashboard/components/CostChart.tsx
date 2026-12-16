"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
const COLORS = ["var(--accent)", "var(--amber)", "var(--gain)", "var(--loss)", "var(--muted)", "#b48cf2"];
export default function CostChart({ data, kinds }: { data: Record<string, any>[]; kinds: string[] }) {
  if (!data.length) return <div className="empty">No cost recorded yet. Every model call and the prorated infrastructure line will appear here.</div>;
  return (
    <div style={{ width: "100%", height: 220 }} role="img" aria-label="Daily cost by category">
      <ResponsiveContainer>
        <BarChart data={data}><CartesianGrid stroke="var(--line)" strokeDasharray="2 4" />
          <XAxis dataKey="day" stroke="var(--muted)" fontSize={11} /><YAxis stroke="var(--muted)" fontSize={11} width={44} tickFormatter={(v) => "$" + Number(v).toFixed(2)} />
          <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", fontSize: 12 }} formatter={(v: any) => "$" + Number(v).toFixed(4)} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {kinds.map((k, i) => <Bar key={k} dataKey={k} stackId="c" fill={COLORS[i % COLORS.length]} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
