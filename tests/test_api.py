from fastapi.testclient import TestClient

from engine.config import reset_settings_cache
from engine.core import rules
from engine.main import app


def test_admin_halt_requires_the_bearer_token_and_flips_the_kill_switch(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "s3cret-token")
    reset_settings_cache()
    c = TestClient(app)  # no lifespan: no migrations/scheduler in unit tests
    assert c.post("/admin/halt").status_code == 401
    assert c.post("/admin/halt", headers={"Authorization": "Bearer nope"}).status_code == 401
    r = c.post("/admin/halt", headers={"Authorization": "Bearer s3cret-token"})
    assert r.status_code == 200 and r.json()["trading_halted"] is True
    assert rules.get_active_ruleset(fresh=True).trading_halted is True
    assert c.get("/health").json()["trading_halted"] is True
    assert c.post("/admin/resume", headers={"Authorization": "Bearer s3cret-token"}).json()["trading_halted"] is False
    assert c.post("/admin/run/nope", headers={"Authorization": "Bearer s3cret-token"}).status_code == 404


def test_admin_disabled_without_a_configured_token(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "")
    reset_settings_cache()
    assert TestClient(app).post("/admin/halt", headers={"Authorization": "Bearer "}).status_code == 503
