# Runbook

Everything here is paper trading. The engine refuses to start against any Alpaca URL that is not `paper-api`.

## 0. What only a person can do

I cannot create accounts or enter secrets for you. You need:

1. **Alpaca paper account** (alpaca.markets → Paper). Generate a paper API key pair. Confirm the account shows $100,000.
2. **Postgres** — Neon free tier is fine. Copy the connection string. For the dashboard, create a read-only role.
3. **LLM key — Google Gemini (or Anthropic).** Create a key in Google AI Studio and set `GEMINI_API_KEY`. Use a key on a project with **billing limits / a quota you are comfortable with**: the engine also stops itself at `llm_daily_budget_usd` ($5/day by default), but a provider-side cap cannot be bypassed by a bug. The default models are `gemini-3.8-flash` (analysis) and `gemini-3.5-flash-lite` (classification), taken from Google's model list on 16 Dec 2026 (`gemini-2.5-flash` is deprecated). Confirm they appear for your key in AI Studio; override with `GEMINI_MODEL_ANALYST` / `GEMINI_MODEL_CLASSIFIER` if not. If you set both keys, Anthropic wins unless `LLM_PROVIDER=gemini`.
4. **Gmail mailbox for the system** with 2-step verification and an **app password**. The same mailbox sends the report and is read for operator mail.
5. **Railway** (engine) and **Vercel** (dashboard) accounts, and a GitHub repo to deploy from.

## 1. Environment variables

Engine (Railway): copy `.env.example`. Required: `ALPACA_KEY_ID`, `ALPACA_SECRET_KEY`, `DATABASE_URL`, `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`),
`SMTP_USER`, `SMTP_PASS`, `OPERATOR_EMAIL`, `REPORT_TO`, `ADMIN_TOKEN` (long random), `SEC_CONTACT_EMAIL`, `DASHBOARD_URL`.
Leave `DRY_RUN=true` for now.

Dashboard (Vercel, root directory `dashboard`): `DATABASE_URL` (read-only role), `NEXT_PUBLIC_TZ_DISPLAY`, `INCEPTION_EQUITY`.

## 2. Deploy

- Engine: Railway → new project from the repo → it builds the `Dockerfile` and uses `railway.toml` (health check `/health`, restart always, **one replica, one worker** — the scheduler is in-process). Migrations and seed run at boot.
- Dashboard: Vercel → import repo → root directory `dashboard`.
- Uptime: point UptimeRobot or Better Stack at `https://<engine>/health` every 5 minutes with email alerts. `/health` returns `status`, db, last run per job, `dry_run`, `rules_version`, `halted`, and scheduler state.
- Family links: the seed creates 14 families with random tokens. Read them from the `families` table and send each family `https://<dashboard>/family/<token>`. Replace the `.example` placeholder emails first.

## 3. Pre-flight checklist (do all of it before flipping DRY_RUN)

Run from your machine with the production env loaded (or in the Railway shell):

```bash
python -m engine.preflight
```

It checks: paper guard; account equity near $100,000; calendar from Alpaca; IEX data; Alpaca news; the news websocket reconnecting after a forced drop; SEC EDGAR with the required User-Agent; one metered LLM call; a test email to the operator. Every line must say PASS.

Then, once, with the market open:

```bash
python -m engine.preflight --live-order
```

This places ONE paper market order on SPY, waits for the fill, closes it, and replays the same `client_order_id` to prove no second order is created.

Also confirm by hand:

- [ ] The test email arrived, and a reply from the operator address to the system mailbox produces an in-thread answer within ~10 minutes (send "what are the rules?").
- [ ] `/health` is green and the uptime monitor is watching it.
- [ ] The dashboard `/desk` shows a heartbeat under 10 minutes old and a RUNNING pill.
- [ ] Provider-side LLM spend limit / quota is set. `/health` shows `llm_provider` and `llm_configured: true`.
- [x] D-07 (conviction formula) confirmed by the operator.
- [ ] Trigger one dry cycle: `curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://<engine>/admin/run/intraday_cycle`, then read `/desk` → Operations log.

## 4. Going live (still paper)

Set `DRY_RUN=false` on Railway and redeploy. Watch the first two cycles from `/desk`. In dry-run the report subject carries `[DRY RUN]`; it disappears when you flip.

## 5. Operating

| Want | Do |
|---|---|
| Stop all new trading now | `curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://<engine>/admin/halt` (sets the `trading_halted` rule; exits keep running) |
| Resume | same with `/admin/resume` |
| Run a job by hand | `POST /admin/run/<job>` (premarket_sweep, final_sweep, open_entries, intraday_cycle, safety_sweep, preclose, reconcile, daily_report, final_report, inbox_poll, heartbeat) |
| Change a rule | Email from the operator address, plain English. The reply shows before/after and the effect on open positions |
| Flatten everything | Email "sell everything by <day>" (sets `flatten_all_by`; positions are force-closed from 15 minutes before that close). For *immediately*: halt, then close positions in Alpaca's paper dashboard — the engine will book them as orphans/closed at the next reconcile |
| See why a trade happened | `/desk` → Trades → click the row |

## 6. When something breaks

- **Engine down / health failing:** Railway restarts it. Broker-side OCO exits keep protecting open positions while it is down. The `reconcile` job (and safety sweep) books fills that happened meanwhile and flags positions the database does not know about (risk event `orphan_position`). After a restart, run `POST /admin/run/reconcile` and check the Operations log.
- **Alpaca or news feed down:** the cycle records the error and skips. Open positions are still protected by their broker-side OCO exits and the 5-minute safety sweep.
- **LLM unavailable or over budget:** no new candidates are scored (the system fails towards not trading); exits and the report still run.
- **Mail down:** a failed send is recorded with its error. Re-send with `POST /admin/run/daily_report` once mail is back; nothing else depends on mail.
- **Rules change did something odd:** `/desk` → Rules & amendments shows every version with the email excerpt. To revert, email the old value as a new instruction; never edit rule rows by hand (the table is append-only on purpose, and a hand edit would break the audit trail).
- **Position still open after the deadline:** the safety sweep and `preclose` force-close at the deadline minus 15 minutes. If one survives, close it in Alpaca by hand and note it; R2/R8 breaches are logged as risk events.

## 7. After the pilot

`final_report` mails the pilot summary after the 18 Dec close. Stop the Railway service so it does not keep polling, and keep the database for the committee pack at `/desk/committee`.

## Using an existing Gmail mailbox instead of a new one

It works, but: (1) it must be Gmail with 2-Step Verification, and you use an **app password**, never the account's normal password; (2) the engine reads every UNREAD message in the INBOX and marks it read. Mail from anyone but `OPERATOR_EMAIL` is logged and ignored; automated senders (no-reply, newsletters, auto-replies) are never answered; other humans get one polite "this mailbox only takes instructions from the operator" reply per day. If you don't want even that, set `ACK_NON_OPERATOR_MAIL=false`; (3) set `SEC_CONTACT_EMAIL` to the same address (SEC requires a contact in the request header). A Gmail label/filter that skips the inbox for other mail is the cleanest way to keep your own mail out of the engine's sight.

## Outgoing mail on Railway (SMTP is blocked on Trial/Hobby plans)

Pre-flight on 16 Dec showed `OSError: [Errno 101] Network is unreachable` for the test email: Railway blocks outbound SMTP (ports 25/465/587) below the Pro plan. Two fixes: upgrade to Pro, or send over HTTPS through the Apps Script relay in `scripts/gmail_relay.gs` (free, sends from your own Gmail):

1. script.google.com → New project → paste `scripts/gmail_relay.gs`; set `SECRET` to a long random string.
2. Deploy → New deployment → Web app → Execute as **Me**, access **Anyone** → authorise (Google shows an "unverified app" notice for your own script: Advanced → Go to project).
3. In Railway add `MAIL_RELAY_URL` (the web-app URL ending `/exec`) and `MAIL_RELAY_SECRET` (the same string as `SECRET`).
4. `POST /admin/preflight` again; `/health` then shows `mail_send_via: https_relay`.

The relay only mails addresses in its `ALLOWED_TO` list (the operator), so a leaked URL cannot be used to spam. Inbound mail still uses IMAP on port 993, which Railway allows (pre-flight has a check for it). Replies thread by the `Re:` subject.
