import type { Header } from "@/lib/data";
export function statusOf(h: Header, now = Date.now()) {
  const age = h.lastHeartbeat ? (now - new Date(h.lastHeartbeat).getTime()) / 60000 : Infinity;
  if (age > 10) return { cls: "crit", label: h.lastHeartbeat ? `NO HEARTBEAT ${Math.round(age)}m` : "NO HEARTBEAT YET" };
  if (h.halted) return { cls: "halt", label: "HALTED" };
  if (h.marketOpen === false) return { cls: "closed", label: "MARKET CLOSED" };
  return { cls: "run", label: "RUNNING" };
}
export default function StatusPill({ h }: { h: Header }) {
  const s = statusOf(h);
  return <span className={`pill ${s.cls}`} title="Derived from the engine heartbeat (every 5 minutes) and the trading_halted rule"><i />{s.label}{h.dryRun ? " · DRY RUN" : ""}</span>;
}
