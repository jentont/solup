import pytest
from app.config import Settings


@pytest.mark.parametrize("raw, expected", [
    ("5555577034", [5555577034]),
    ("[123,456]", [123, 456]),
    ("[]", []),
])
def test_admin_ids(monkeypatch, raw, expected):
    monkeypatch.setenv("ADMIN_IDS", raw)
    assert Settings(_env_file=None).admin_ids == expected
