"use client";
import { useEffect, useState } from "react";
const ITEMS = [
  ["Desk", "/desk"], ["Desk · trades", "/desk#trades"], ["Desk · no-trade ledger", "/desk#ledger"], ["Desk · rules & amendments", "/desk#amendments"],
  ["Desk · sources", "/desk#sources"], ["Desk · cost", "/desk#cost"], ["Desk · operations", "/desk#ops"], ["Committee pack (printable)", "/desk/committee"],
  ["Export trades CSV", "/api/export/trades"], ["Mr Anand overview", "/overview"], ["Role chooser", "/"],
];
export default function Palette() {
  const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setQ(""); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, []);
  if (!open) return null;
  const hits = ITEMS.filter(([l]) => l.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="pal" onClick={() => setOpen(false)}>
      <div onClick={(e) => e.stopPropagation()}>
        <input autoFocus placeholder="Jump to…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) location.href = hits[0][1]; }} />
        <div style={{ marginTop: 6 }}>{hits.map(([l, h]) => <a key={h} href={h}>{l}</a>)}{!hits.length && <div className="empty">No match</div>}</div>
      </div>
    </div>
  );
}
