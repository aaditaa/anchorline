import Icon from "./Icon";
import { ago } from "@/lib/format";

export type ActivityItem = { key: string; ts: string; icon: string; color: string; title: string; sub: string };
const JOBS: Record<string, string> = {
  premarket_sweep: "Pre-market news sweep", daily_report: "Daily report", final_sweep: "Final news sweep", open_entries: "Opening entries",
  intraday_cycle: "Intraday news cycle", safety_sweep: "Safety check", preclose: "Pre-close check", reconcile: "Reconciled with Alpaca",
  final_report: "Final report", inbox_poll: "Inbox checked",
};

/** Newest trade events and risk events, plus the latest run of each job, so a 5-minute job cannot crowd out the rest. */
export function buildActivity(runs: { job: string; startedAt: string; status: string }[], risks: { id: number; ts: string; type: string }[],
  trades: { id: number; symbol: string; openedAt: string; closedAt: string | null }[], n = 5): ActivityItem[] {
  const out: ActivityItem[] = [];
  const seen = new Set<string>();
  for (const r of runs) {
    if (seen.has(r.job)) continue;
    seen.add(r.job);
    const ok = r.status === "ok" || r.status === "success", running = r.status === "running";
    out.push({ key: `j-${r.job}`, ts: r.startedAt, icon: r.job === "inbox_poll" || r.job.endsWith("report") ? "mail" : ok || running ? "check" : "alert",
      color: ok || running ? (r.job === "inbox_poll" ? "#00b8f0" : "#6100ff") : "#f5065f", title: JOBS[r.job] ?? r.job.replace(/_/g, " "), sub: ok ? "Completed" : running ? "Running" : "Failed" });
  }
  for (const k of risks.slice(0, 10)) out.push({ key: `r-${k.id}`, ts: k.ts, icon: "alert", color: "#ff7708", title: "Risk event", sub: k.type.replace(/_/g, " ") });
  for (const t of trades.slice(0, 10)) {
    out.push({ key: `o-${t.id}`, ts: t.openedAt, icon: "trades", color: "#0061d5", title: "Trade opened", sub: t.symbol });
    if (t.closedAt) out.push({ key: `c-${t.id}`, ts: t.closedAt, icon: "trades", color: "#f5065f", title: "Trade closed", sub: t.symbol });
  }
  return out.sort((a, b) => +new Date(b.ts) - +new Date(a.ts)).slice(0, n);
}

export default function Activity({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <div className="empty">Nothing has run yet.</div>;
  return (
    <div>{items.map((a) => (
      <div className="act" key={a.key}>
        <span className="when">{ago(a.ts)}</span>
        <span className="dot" style={{ background: a.color }}><Icon name={a.icon} /></span>
        <span style={{ minWidth: 0 }}><div className="t">{a.title}</div><div className="s">{a.sub}</div></span>
      </div>))}
    </div>
  );
}
