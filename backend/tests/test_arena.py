from collections import Counter
from unittest.mock import patch

from app import arena


def test_each_unit_buys_one_ticket():
    players = [dict(uid=1, amount=10), dict(uid=2, amount=50)]
    with patch.object(arena.secrets, "randbelow", side_effect=range(60)) as draw:
        wins = Counter(arena.choose(players)["uid"] for _ in range(60))
    assert wins == {1: 10, 2: 50}
    assert all(call.args == (60,) for call in draw.call_args_list)
