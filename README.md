# Anchorline Capital — autonomous news-driven pilot

Anchorline runs a five-day pilot (14–18 Dec 2026) of a system that reads company news and filings, decides whether a specific event justifies a trade, and trades a **$100,000 Alpaca paper account** without anyone at a keyboard. Prices are real; the money is not. Every position is tied to one identified news item, held at most three trading days, and explained in writing with the headline and URL. A quiet day with no trades is a valid, reported outcome. The committee can change the rules by email mid-pilot; the system replies in-thread with a before/after table and follows the new rule from that moment. A dashboard shows every decision's evidence, and a daily email report goes to the operator.

## Live links

- Dashboard: https://anchorline-dashboard-nu.vercel.app (desk: `/desk`, overview: `/overview`, one private link per family: `/family/<token>`)
- Engine health: https://engine-production-22c2d5b5.up.railway.app/health
- Code: https://github.com/aaditaa/anchorline

## Architecture

```
 Alpaca news (REST+WS) ─┐
 SEC EDGAR 8-K feed ────┼─> harvester ─> clusters ─> analyst (LLM scores, Python decides)
 Company IR pages ──────┘                                │ candidates
                                                         v
 operator email ─> inbox agent ─> rules (append-only, versioned) ─> risk guardian R1–R7
                                          ^                              │ pass
                                          │ read fresh every cycle       v
 Postgres  <────────── executor (idempotent orders, broker-side OCO exits) ─> Alpaca (paper)
    │                                                                      │
    ├─ exit manager (deadlines, stops, thesis invalidation) <── reconcile <─┘
    ├─ scorer: source weights + shadow book of rejected candidates
    ├─ reporter ─> daily email          └─ cost meter
    └─> Next.js dashboard  /desk  /family/<token>  /overview
```

`engine/` is a FastAPI + APScheduler service (Python 3.12, SQLAlchemy 2, alpaca-py; Gemini or Anthropic as the model). `dashboard/` is a separate Next.js 15 app that reads the same Postgres.

## How a trade is decided

1. **Harvest** news; de-duplicate into one cluster per event and symbol, noting how many independent outlets carried it.
2. **Analyse.** The model returns materiality, novelty, a thesis and a direction. The article is passed as delimited, untrusted data; the ticker is always taken from the cluster, never from model output.
3. **Conviction** is computed in Python from materiality, novelty, source weight and corroboration. Below `min_conviction` it is rejected and logged with the reason.
4. **Guardian** checks R1–R7 plus position count and size, from the ruleset in force *now*. All checks are recorded, pass or fail.
5. **Size** comes from the rules (target % of equity, capped by the position and cash-floor limits). The model never sets quantity.
6. **Execute:** decision row first, then an order with a deterministic `client_order_id`, then a broker-side stop/target (OCO).
7. **Exit** on target, stop, thesis invalidation, or the deadline — whichever comes first. Deadlines are recomputed from the current rules each cycle, so an amendment pulls them forward.

## Rules and amendments

R1–R8 live in a database table as versioned, append-only rows, seeded at first boot (`docs/RUNBOOK.md`, `CLAUDE.md`). Email from the operator address is classified, extracted, **validated in Python against bounds** (e.g. position cap ≤ 20%; shorting and margin can never be enabled), applied as a new version, and answered in-thread. Questions ("what are you holding?") are answered deterministically from the database. Ambiguous mail gets one clarifying question and changes nothing. Mail from anyone else is logged and ignored.

## How the system learns about sources

Each source has a weight in [0.1, 0.95] starting from a tier prior. After a trade closes: `w ← w + 0.25 × (outcome − w)` where outcome is 1 if the thesis beat SPY by more than 0.5% over the holding period, else 0; credit is shared across the sources that carried the story by publication order. Rejected candidates form a **shadow book**: they are scored later at their own horizon and move weights at half strength, so the system also learns from trades it did not take. With about 20 trades, treat weights as hints.

## Schedule (UTC in code; December: ET = UTC−5, IST = UTC+5:30)

| Job | IST | ET | Note |
|---|---|---|---|
| daily_report | 19:15 | 08:45 | email to operator |
| premarket_sweep | 18:00 | 07:30 | |
| final_sweep | 19:55 | 09:25 | |
| open_entries | 20:05 | 09:35 | |
| intraday_cycle | 19:30–02:10, every 20 min | 09:00–15:40 | trading days only (Alpaca calendar) |
| safety_sweep | every 5 min in session | | stops, deadlines, reconcile |
| preclose | 02:15 | 15:45 | |
| reconcile | 02:45 | 16:15 | |
| final_report | 03:00 | 16:30 | 18 Dec only |
| inbox_poll / heartbeat | every 10 / 5 min | | |

## Run it locally

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -q                       # 78 tests, in-memory SQLite
TEST_DATABASE_URL=postgresql+psycopg://user@host/testdb .venv/bin/python -m pytest -q   # same suite on Postgres
cp .env.example .env                                # fill in; leave DRY_RUN=true
DATABASE_URL=sqlite:///local.db .venv/bin/uvicorn engine.main:app --port 8000
cd dashboard && npm install && npm run dev          # needs DATABASE_URL pointing at the same database
```

Deploying and the pre-flight checklist: **`docs/RUNBOOK.md`**. Design choices and deliberate departures from the brief: **`docs/DECISIONS.md`**.

Dashboard URL: _add after the Vercel deploy_.

## Limitations — read before relying on any number

- **Not exercised against live services in development.** Alpaca, the LLM provider and SMTP/IMAP were never called while building this (no keys). The unit and simulated-cycle tests pass; `python -m engine.preflight` is the first real contact and must be run.
- **Data is IEX-only** on the free Alpaca feed: volume and prices reflect one venue, so liquidity filters are conservative and quotes can differ from the consolidated tape.
- **Paper fills are optimistic.** No real slippage, queue position or market impact.
- **Five days is not a sample.** About 20 trades cannot distinguish skill from luck; source weights barely move.
- **Starts in dry-run.** `DRY_RUN=true` places no orders until you flip it after pre-flight.
- The LLM can be wrong or manipulated by article text. Defences (delimited data, validated outputs, Python sizing and rule checks) reduce that risk; they do not remove it.
- No replay scrubber; `/desk` has no login of its own (see D-16).
