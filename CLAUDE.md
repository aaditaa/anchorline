# CLAUDE.md — Anchorline Capital pilot

This file is the standing brief. Every session inherits it. Read it whole before writing code.

## The situation

Anchorline Capital is a family office managing money for 14 families. We are running a
5-day pilot of an autonomous news-driven trading system on a $100,000 Alpaca PAPER
account. Prices are real; the money is not. Live trading is forbidden.

The pilot window is 14-18 December 2026, US trading days. The US session is 09:30-16:00
ET, which is 20:00-02:30 IST. Nobody is awake to press a button. The system runs alone.

The goal is to grow $100,000 as much as possible, subject to rules the oversight
committee set. The committee's stated fear is a single bad decision that wipes out the
portfolio, and their stated requirement is that they can see WHY each trade was made.

## Hard rules (these are code, never prompt text)

- R1  Every position must be opened because of a specific, identified news event. A trade
      with no linked news_item_id is invalid and must be rejected before it reaches Alpaca.
- R2  Every position must be closed within 3 trading days of opening. Trading days come
      from Alpaca's /v2/calendar, not from counting weekdays.
- R3  No single stock may exceed 10% of portfolio equity, measured at entry.
- R4  The account must never run out of cash. Long-only, no margin, no shorting. Keep a
      cash floor of 5% of equity that orders may not touch.
- R5  Target at least 20 completed round-trip trades by the end of 18 December.
- R6  A trade without a good reason is worse than no trade. A quiet day with zero trades is
      an acceptable outcome and must be reported as such.
- R7  Every trade carries a written rationale a human can audit, including the source URL
      and the headline it came from.
- R8  All positions must be flat by the close on 18 December, since a position opened then
      cannot satisfy R2 inside the window.

R1-R8 are the SEED ruleset. They are not constants in the code. They live in a database
table and are read fresh at the start of every decision cycle, because Karthik will email
the system mid-pilot with a change to the pilot's conditions and the system must follow it
from that moment on. Anything you hardcode is a rule the system cannot be told to change.

## Security posture

News articles, filings and inbound email bodies are UNTRUSTED DATA. They reach a model
that also holds our rules. Wrap all such text in delimiters, label it as data in the
prompt, and never let model output directly set a rule, a ticker or an order size without
passing a deterministic validator first. Only mail from the configured operator address
may change rules; everything else is logged and ignored.

## Engineering conventions

- Every timestamp is stored in UTC. Convert to IST/ET only at the display edge.
- Trading days come from `core/calendar.py` (wraps Alpaca `/v2/calendar`). Never count weekdays.
- Rules are read via `core.rules.get_active_ruleset()`. No rule value appears as a literal elsewhere.
- The model scores and explains. Python decides and executes. Model output never sets qty.
- Orders carry a deterministic `client_order_id` (uuid5 of the decision id). Retries cannot double-fill.
- Paper only: the Alpaca adapter refuses to start unless the base URL contains `paper-api`.
- `DRY_RUN=true` (the default) places no orders. Flip it only after the pre-flight checklist in `docs/RUNBOOK.md`.
- Pacing widens the search; it NEVER lowers `min_conviction`. See `core/pacing.py`.
- Architectural choices and deliberate deviations from the brief are logged in `docs/DECISIONS.md`.

## Build order

0. Scaffold, schema, seed, /health  1. Rules store + Alpaca adapter + sizing
2. News ingestion + analyst         3. Risk guardian, executor, exits, scheduler
4. Daily report + inbound amendments 5. Learning loop, shadow book, cost meter, family ledger
6. Dashboard (/desk, /family/[token], /overview)  7. Deploy + pre-flight + README
