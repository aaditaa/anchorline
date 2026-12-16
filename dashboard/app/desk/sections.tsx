import Icon from "@/components/Icon";
import PagedList from "@/components/PagedList";
import Panel from "@/components/Panel";
import Spark from "@/components/Spark";
import { pct, pctPlain, pnlClass, reasonLabel, usd, usdSigned, when, whenET, whenIST } from "@/lib/format";
import type { Amendment, LedgerRow, SourceRow, TradeRow } from "@/lib/data";

export function Constraints({ values, trades, equity, cash }: { values: Record<string, any>; trades: TradeRow[]; equity: number | null; cash: number | null }) {
  const open = trades.filter((t) => t.status === "open");
  const maxPos = Number(values.max_position_pct ?? 0.1), floor = Number(values.cash_floor_pct ?? 0.05), maxOpen = Number(values.max_position_count ?? 0);
  const rows: { name: string; value: string; limit: string; frac: number; kind: "" | "amb" | "bad"; note?: string }[] = [];
  if (equity) {
    const biggest = open.reduce((m, t) => Math.max(m, (t.marketValue ?? 0) / equity), 0);
    rows.push({ name: "R3 largest position", value: pctPlain(biggest), limit: `limit ${pctPlain(maxPos, 0)}`, frac: biggest / maxPos, kind: biggest > maxPos ? "bad" : biggest > maxPos * 0.85 ? "amb" : "" });
    const cp = cash != null ? cash / equity : null;
    if (cp != null) rows.push({ name: "R4 cash vs 5% floor", value: pctPlain(cp), limit: `floor ${pctPlain(floor, 0)}`, frac: Math.min(1, floor / Math.max(cp, 1e-9)), kind: cp < floor ? "bad" : cp < floor * 1.5 ? "amb" : "" });
  }
  if (maxOpen) rows.push({ name: "Open positions", value: `${open.length}`, limit: `max ${maxOpen}`, frac: open.length / maxOpen, kind: open.length >= maxOpen ? "amb" : "" });
  const next = open.slice().sort((a, b) => +new Date(a.deadlineAt) - +new Date(b.deadlineAt))[0];
  return (
    <Panel id="constraints" title="Constraint monitor" source="Latest portfolio snapshot and the rules in force, computed when this page loaded.">
      {!equity ? <div className="empty">No portfolio snapshot yet.</div> : <div className="grid">
        {rows.map((r) => (<div key={r.name}><div style={{ display: "flex", justifyContent: "space-between" }}><span>{r.name}</span><span className="mono">{r.value} <span className="subtle">{r.limit}</span></span></div><div className={`bar ${r.kind}`}><div style={{ width: `${Math.min(100, r.frac * 100)}%` }} /></div></div>))}
        <div>R2 next forced exit: {next ? <span className="mono">{next.symbol} · {whenET(next.deadlineAt)} <span className="subtle">({whenIST(next.deadlineAt)})</span></span> : <span className="subtle">no open positions</span>}</div>
      </div>}
    </Panel>
  );
}

export function TradesPanel({ trades, error }: { trades: TradeRow[]; error: string | null }) {
  const items = trades.map((t) => ({
    id: t.id,
    text: [t.symbol, t.headline, t.sourceName, t.status, reasonLabel(t.exitReason)].join(" "),
    node: (
      <details className="row">
        <summary><div className="trow">
          <b>{t.symbol}</b>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={t.headline ?? t.rationale}>{t.headline ?? t.rationale.slice(0, 90)}</span>
          <span className="opt subtle">{when(t.openedAt)}</span>
          <span className={`opt mono ${pnlClass(t.pnl)}`}>{t.pnl == null ? usd(t.marketValue, 0) : `${usdSigned(t.pnl, 0)} (${pct(t.pnlPct)})`}</span>
          <span className={`state ${t.status === "open" ? "open" : "done"}`}>{t.status === "open" ? "Open" : "Closed"}</span>
        </div></summary>
        <Evidence t={t} />
      </details>
    ),
  }));
  return (
    <Panel id="trades" title="Trades" source="trades joined to candidates, news_items, sources and decisions. Everything shown was stored at decision time." error={error}>
      {!trades.length ? <div className="empty">No trades yet. A quiet session is a valid outcome (R6) — see the no-trade ledger for what was considered and why it was not traded.</div> : (
        <PagedList items={items} action={<a className="btn primary" href="/api/export/trades"><Icon name="export" />Export CSV</a>}
          head={<div className="trow thead"><span>Symbol</span><span>News — click a row for evidence</span><span className="opt">Opened</span><span className="opt">Value / P&amp;L</span><span>Status</span></div>} />
      )}
    </Panel>
  );
}

function Evidence({ t }: { t: TradeRow }) {
  return (
    <div className="prov">
      <div><b>1 · News</b>{t.url ? <a href={t.url} target="_blank" rel="noreferrer">{t.headline}</a> : t.headline ?? "—"} <span className="subtle">· published {t.publishedAt ? whenET(t.publishedAt) : "—"}</span></div>
      <div><b>2 · Source</b>{t.sourceName ?? "—"} <span className="tag">{t.sourceTier ?? "?"}</span> weight at decision <span className="mono">{t.sourceWeight?.toFixed(2) ?? "—"}</span> · corroboration <span className="mono">{t.corroboration ?? "—"}</span></div>
      <div><b>3 · Analysis</b>materiality <span className="mono">{t.materiality?.toFixed(2) ?? "—"}</span> · novelty <span className="mono">{t.novelty?.toFixed(2) ?? "—"}</span> · conviction <span className="mono">{t.conviction?.toFixed(3) ?? "—"}</span></div>
      <div><b>Thesis</b>{t.thesis ?? "—"}</div>
      <div><b>4 · Rule checks</b>{t.checks?.length ? t.checks.map((c) => <span key={c.name} className={`tag ${c.passed ? "ok" : "bad"}`} title={c.detail} style={{ marginRight: 4 }}>{c.passed ? "✓" : "✗"} {c.name}</span>) : "—"} <span className="subtle">under ruleset v{t.decisionRulesVersion ?? t.rulesVersion ?? "?"}</span></div>
      <div><b>5 · Execution</b><span className="mono">{t.qty} @ {usd(t.entryPrice)}</span> opened {whenIST(t.openedAt)} {t.minutesToAct != null && <span className="subtle">({t.minutesToAct} min after publication)</span>}</div>
      <div><b>Exit plan</b>stop <span className="mono">{usd(t.stop)}</span> · target <span className="mono">{usd(t.target)}</span> · must close by <span className="mono">{whenET(t.deadlineAt)}</span></div>
      {t.deadlineNote && <div className="subtle"><b>Deadline note</b>{t.deadlineNote}</div>}
      {t.closedAt && <div><b>6 · Outcome</b>closed {whenIST(t.closedAt)} @ <span className="mono">{usd(t.exitPrice)}</span> · {reasonLabel(t.exitReason)} · thesis {t.thesisPlayedOut == null ? "not yet scored" : t.thesisPlayedOut ? "played out (beat SPY by >0.5%)" : "did not play out"}</div>}
      <div className="subtle"><b>Rationale (R7)</b>{t.rationale}</div>
    </div>
  );
}

export function LedgerPanel({ rows, error }: { rows: LedgerRow[]; error: string | null }) {
  const scored = rows.filter((r) => r.shadowPnlPct != null);
  const missed = scored.filter((r) => (r.shadowPnlPct ?? 0) > 0.005);
  return (
    <Panel id="ledger" title="No-trade ledger" source="Candidates that were rejected or expired. Shadow P&L is the hypothetical return at the candidate's horizon, scored from market data — it is never traded." error={error}>
      {!rows.length ? <div className="empty">Nothing rejected yet.</div> : <>
        <p className="subtle">{rows.length} considered and declined · {scored.length} scored in hindsight · {missed.length} would have gained &gt;0.5% — the cost of discipline, shown not hidden.</p>
        <div className="scroll"><table><thead><tr><th>When</th><th>Symbol</th><th>Headline</th><th>Why not</th><th className="num">Conv.</th><th className="num">Shadow</th></tr></thead><tbody>
          {rows.slice(0, 60).map((r) => (<tr key={r.id}><td className="subtle">{when(r.createdAt)}</td><td className="mono">{r.symbol ?? "—"}</td><td>{r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.headline}</a> : r.headline}</td><td><span className="tag">{reasonLabel(r.reason)}</span></td><td className="num">{r.conviction.toFixed(2)}</td><td className={`num ${pnlClass(r.shadowPnlPct)}`}>{r.shadowPnlPct == null ? "pending" : pct(r.shadowPnlPct)}</td></tr>))}
        </tbody></table></div></>}
    </Panel>
  );
}

export function SourcesPanel({ rows, error }: { rows: SourceRow[]; error: string | null }) {
  return (
    <Panel id="sources" title="Source league" source="sources.weight and source_score_history. Weights move by w += 0.25 × (outcome − w) after each closed trade; rejected candidates update at half strength." error={error}>
      {!rows.length ? <div className="empty">No sources configured.</div> : <div className="scroll"><table><thead><tr><th>Source</th><th>Tier</th><th className="num">Weight</th><th>Trend</th><th className="num">Trades</th><th className="num">Win</th><th className="num">Avg</th><th className="num">Shadow upd.</th></tr></thead><tbody>
        {rows.map((s) => (<tr key={s.id}><td>{s.name}</td><td><span className="tag">{s.tier}</span></td><td className="num">{s.weight.toFixed(3)}</td><td><Spark values={[...s.history.map((h) => h.w)]} /></td><td className="num">{s.trades}</td><td className="num">{s.closed ? pctPlain(s.wins / s.closed, 0) : "—"}</td><td className={`num ${pnlClass(s.avgPnl)}`}>{s.avgPnl == null ? "—" : pct(s.avgPnl)}</td><td className="num">{s.shadowN}</td></tr>))}
      </tbody></table></div>}
      <p className="subtle">Small samples: a weight built on a handful of trades is a hint, not a finding.</p>
    </Panel>
  );
}

export function AmendmentsPanel({ rows, error, version }: { rows: Amendment[]; error: string | null; version: number }) {
  return (
    <Panel id="amendments" title={`Rules & amendments — v${version} in force`} source="rule_amendments, with the email excerpt that triggered each. The rules table is append-only." error={error}>
      {!rows.length ? <div className="empty">No amendments. The seed rules R1–R8 are in force unchanged.</div> : rows.map((a) => (
        <div key={a.id} className="prov" style={{ marginBottom: 10 }}>
          <div><b>{when(a.createdAt)} IST</b>{a.applied ? <span className="tag ok">applied → v{a.version}</span> : <span className="tag amb">not applied</span>} {a.fromAddr && <span className="subtle">from {a.fromAddr}</span>}</div>
          <div><b>Interpretation</b>{a.interpretation ?? "—"}</div>
          {Object.entries(a.diff).map(([k, d]) => <div key={k}><b>{k}</b><span className="mono">{JSON.stringify(d.from)} → {JSON.stringify(d.to)}</span></div>)}
          {a.effectiveFrom && <div className="subtle"><b>Effective from</b>{when(a.effectiveFrom)} IST</div>}
          {a.excerpt && <div className="subtle"><b>Email excerpt</b>“{a.excerpt.slice(0, 220)}”</div>}
          {a.tradeIds.length > 0 && <div className="subtle"><b>Trades under v{a.version}</b>{a.tradeIds.map((i) => `#${i}`).join(", ")}</div>}
        </div>))}
    </Panel>
  );
}
