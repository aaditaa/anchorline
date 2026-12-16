# Architectural decisions

Each entry: what we chose, why, and where it deliberately departs from the brief.

**D-01 Dry-run by default.** `DRY_RUN=true` unless explicitly set false. A mis-set environment must fail
towards "no orders", never towards trading. The pre-flight checklist in RUNBOOK.md ends with flipping it.

**D-02 UTC everywhere.** `UTCDateTime` rejects naive datetimes at bind time, so a naive `datetime.now()` fails
loudly in tests instead of selling on the wrong day. Display conversion only in `core/clock.py` helpers.

**D-03 First migration materialises the models.** `0001_initial` calls `Base.metadata.create_all`. Fine for a
greenfield pilot; every later schema change must be a hand-written Alembic revision.

**D-04 Portable column types.** JSONB/ARRAY on Postgres, JSON on SQLite, so the unit suite runs in-memory while
production runs on Neon. Same models, two dialects.

**D-05 Rules are append-only and versioned globally.** One amendment = one new version number; each changed key
gets a row. `RuleSet.version` = max version among the rows in force. Decisions store that number. Input bounds
(e.g. `max_position_pct` <= 0.20) are guard rails on what an *email* may set, so a typo cannot disable a safety
rule; `allow_short` / `allow_margin` can only ever be false because the engine has no shorting or margin code.

**D-06 Extra rule keys.** The brief's 14 keys plus: `trading_halted` (kill switch), `target_position_pct`
(intended size; capped at `max_position_pct`, so a cap cut by email takes effect without a second change),
`consecutive_loss_trigger`, `consecutive_loss_conviction_bump`.

**D-07 Conviction uses a rescaled source factor (deviation from the brief).** The brief multiplies by the raw
source weight. With the brief's own starting numbers (weight 0.5, corroboration factor 0.8, `min_conviction`
0.62) the maximum possible conviction is 0.40, below the bar, so nothing could ever trade and therefore nothing
could ever teach the learning loop. `core/conviction.py` uses `source_factor = clamp(2 × weight, 0.2, 1.3)`: a
neutral 0.5 source contributes 1.0, a distrusted source drags conviction down, a proven one lifts it. The bar
itself is untouched. **Confirmed by the operator (16 Dec 2026): keep this formula.**

**D-08 `bearish` direction.** The analyst's `direction` enum gains `bearish`. It never opens a position (the book
is long-only). It is used only to detect thesis invalidation on a held name, which triggers an early exit.

**D-09 Extra rule keys.** `max_entry_drift_pct` (refuse an entry whose price has run away from the decision price).

**D-10 Pacing counts opened trades**, not closed ones, because closing is governed by R2/R8, not by choice. Pacing
widens lookback, clusters scored, feed size and poll frequency. It never reduces `min_conviction`.

**D-11 Shadow learning.** Rejected candidates are scored once, at their own horizon (1 trading day if the horizon
is <= 1 day, else 3), and update source weights at half strength (alpha 0.125 against 0.25). Credit for a trade is
split across the cluster's sources by publication rank (1/(1+rank), normalised).

**D-12 `thesis_played_out`** = trade return minus SPY return over the same holding period > +0.5%.

**D-13 Operator mail authentication.** Mail is accepted from the configured operator address. If the headers carry
an explicit dkim/spf/dmarc FAIL it is rejected. If the headers carry no authentication results at all it is
accepted (`allow_unauthenticated_operator_mail`, default true), because some mail paths strip them. Tighten this
for any real money.

**D-14 Report numbers are Python only.** The model may add a commentary paragraph; if it contains any digit the
commentary is dropped. Quiet days are explained from the funnel counters.

**D-15 Extra jobs.** `final_report` (21:30 UTC) runs on the flatten day only. `heartbeat` (every 5 min) records
equity, pacing and liveness for the dashboard status pill.

**D-16 Dashboard reads Postgres directly** from server components; no engine API sits between the page and the
data. Use a read-only database role. Live updates are an SSE tick that triggers a server re-render.
The `/desk` page has no login of its own: keep that URL private or put Vercel password protection in front of
it. Family pages are protected only by an unguessable token.

**D-17 Committee pack is a printable HTML page** (`/desk/committee`, Print → Save as PDF), not a server-rendered PDF.

**D-18 Not built:** the replay scrubber (stepping the dashboard back through the day). Everything it would need
is stored (snapshots, decisions, checks), but the UI is not there.

**D-19 First-run aids.** `scripts/dev_populate.py` fills a LOCAL throwaway database with synthetic rows to eyeball
the dashboard. It refuses any non-local DATABASE_URL. Never run it on the pilot database.

**D-20 Gemini support.** The operator will use a Google Gemini key, so `adapters/llm.py` has a `GeminiLLM` beside the
Anthropic one (plain REST via httpx, JSON-schema-constrained output, same cost metering and loop/budget guard).
Selection: `LLM_PROVIDER=auto` prefers Anthropic if its key is set, else Gemini. Default models are
`gemini-3.8-flash` (analysis; $0.75/$3.75 per 1M tokens until 31 Dec 2026, then $1.50/$7.50) and `gemini-3.5-flash-lite`
(classification; $0.30/$2.50), read from Google's model and price pages on 16 Dec 2026. If Gemini rejects the
response-schema field the adapter retries once in plain JSON mode with the schema in the prompt. Gemini's constrained output is looser than a forced Anthropic tool
call, so every returned field still passes the same Python validators. Tested against a mocked HTTP transport only.

**D-21 The inbox is read for operator mail only (default).** On 16 Dec a school account was used as the engine mailbox
and the first two polls read 100 personal messages (marked read, stored in Postgres; no replies went out because SMTP
is blocked). `INBOX_OPERATOR_ONLY=true` now restricts the IMAP search to unread mail from the operator address. This
departs from "log every other sender": set it to false only for a mailbox dedicated to the engine.

## D-22 Dashboard restyled to the owner's reference design
The owner asked for a light, sidebar-and-gradient-card layout matching a reference image. This departs from the brief's "dark theme default" and "red and green for P&L only": light is now the default (dark stays one click away) and red also appears as a card and chart colour. P&L text is still green or red with a sign. Every figure shown still comes from the database; the reference's decorative menu items and buttons were not copied.
