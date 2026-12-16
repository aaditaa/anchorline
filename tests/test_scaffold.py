from sqlalchemy import func, select

from engine.core import rules
from engine.core.guards import LiveTradingForbidden, assert_paper
from engine.db.models import Family, Rule, Source
from engine.db.session import session_scope
from engine.main import health_payload


def test_seed_counts():
    with session_scope() as s:
        assert s.execute(select(func.count(Family.id))).scalar() == 14
        assert s.execute(select(func.sum(Family.units))).scalar() == 100_000
        assert s.execute(select(func.count(Source.id))).scalar() >= 3
        v1 = s.execute(select(Rule).where(Rule.version == 1, Rule.source == "seed")).scalars().all()
        keys = {r.key for r in v1}
        assert {"max_position_pct", "max_hold_trading_days", "cash_floor_pct", "min_conviction"} <= keys
        assert {f"text.R{i}" for i in range(1, 9)} <= keys


def test_seed_is_idempotent():
    from engine.db.seed import seed
    with session_scope() as s:
        before = s.execute(select(func.count(Rule.id))).scalar()
        seed(s)
        assert s.execute(select(func.count(Rule.id))).scalar() == before
        assert s.execute(select(func.count(Family.id))).scalar() == 14


def test_paper_guard():
    assert_paper("https://paper-api.alpaca.markets")
    try:
        assert_paper("https://api.alpaca.markets")
    except LiveTradingForbidden:
        return
    raise AssertionError("live URL was accepted")


def test_health():
    h = health_payload()
    assert h["db"] == "ok" and h["status"] == "ok"
    assert h["rules_version"] == 1 and h["dry_run"] is True


def test_active_ruleset_seed():
    rs = rules.get_active_ruleset(fresh=True)
    assert rs.max_position_pct == 0.10 and rs.max_hold_trading_days == 3 and rs.version == 1
    assert rs.flatten_all_by.isoformat().startswith("2026-12-18T21:00:00")  # 16:00 ET in UTC
