"use client";
import { useState } from "react";
export type PagedItem = { id: number; text: string; node: React.ReactNode };
export default function PagedList({ items, head, action, pageSize = 8 }: { items: PagedItem[]; head: React.ReactNode; action?: React.ReactNode; pageSize?: number }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const hits = items.filter((i) => i.text.toLowerCase().includes(q.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(hits.length / pageSize)), p = Math.min(page, pages);
  const from = (p - 1) * pageSize, shown = hits.slice(from, from + pageSize);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => Math.abs(n - p) <= 2 || n === 1 || n === pages);
  return (
    <>
      <div className="tools noprint">{action}<input className="search" type="search" placeholder="Search" aria-label="Search trades" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      {head}
      {shown.map((i) => <div key={i.id}>{i.node}</div>)}
      {!shown.length && <div className="empty">No trade matches “{q}”.</div>}
      <div className="pager"><span>Showing {shown.length ? from + 1 : 0} to {from + shown.length} of {hits.length} entries</span>
        <span><button type="button" aria-label="Previous page" disabled={p === 1} onClick={() => setPage(p - 1)}>‹</button>
          {nums.map((n) => <button type="button" key={n} className={n === p ? "on" : ""} onClick={() => setPage(n)}>{n}</button>)}
          <button type="button" aria-label="Next page" disabled={p === pages} onClick={() => setPage(p + 1)}>›</button></span></div>
    </>
  );
}
