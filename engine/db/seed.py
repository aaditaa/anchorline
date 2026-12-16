"""Idempotent seed: rules v1, 14 families, starter sources, tier priors."""
from __future__ import annotations

import secrets

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from engine.core import rules
from engine.db.models import Family, Source, TierPrior

# Uneven allocations summing to exactly 100,000 units ($1.00/unit at inception).
FAMILIES: list[tuple[str, int]] = [
    ("Subramanian", 14500), ("Venkataraman", 11200), ("Krishnamurthy", 9800),
    ("Raghunathan", 9400), ("Balasubramaniam", 8600), ("Narayanan", 8100),
    ("Srinivasan", 7300), ("Chidambaram", 6900), ("Ramanathan", 6200),
    ("Swaminathan", 5500), ("Viswanathan", 4700), ("Padmanabhan", 3800),
    ("Muthukrishnan", 2600), ("Ananthakrishnan", 1400),
]
assert sum(u for _, u in FAMILIES) == 100_000 and len(FAMILIES) == 14

# Starter sources. Brief: tier + weight 0.5. Per-domain outlets are created on demand at the tier prior.
STARTER_SOURCES: list[tuple[str, str, str]] = [
    ("SEC EDGAR 8-K", "sec.gov", "regulator"),
    ("Benzinga (via Alpaca)", "benzinga.com", "wire"),
    ("Company IR newsrooms", "investor-relations", "outlet"),
    ("Aggregators (unattributed)", "aggregator", "aggregator"),
    ("Social (unverified)", "social", "social"),
]

# Starting priors per tier (updated as outcomes arrive). New sources start at their tier's prior.
TIER_PRIORS = {"regulator": 0.60, "wire": 0.55, "outlet": 0.50, "aggregator": 0.40, "social": 0.30}


def seed(session: Session) -> dict[str, int]:
    rules.seed_rules(session)
    if not session.execute(select(func.count(Family.id))).scalar():
        for name, units in FAMILIES:
            session.add(Family(
                name=f"{name} Family",
                contact_email=f"contact@{name.lower()}.example",
                units=units,
                token=secrets.token_urlsafe(18),
            ))
    for tier, w in TIER_PRIORS.items():
        if not session.get(TierPrior, tier):
            session.add(TierPrior(tier=tier, weight=w))
    for name, domain, tier in STARTER_SOURCES:
        if not session.execute(select(Source).where(Source.name == name)).scalar():
            session.add(Source(name=name, domain=domain, tier=tier, weight=0.5))
    session.flush()
    return {
        "rules": session.execute(select(func.count()).select_from(rules.Rule)).scalar() or 0,
        "families": session.execute(select(func.count(Family.id))).scalar() or 0,
        "sources": session.execute(select(func.count(Source.id))).scalar() or 0,
    }
