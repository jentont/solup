"""Shared demo arena. Each round is settled in the same transaction as the wallet."""
import asyncio
import logging
import secrets
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import JSON, Integer, update
from sqlalchemy.orm import Mapped, mapped_column

from . import wallet
from .auth import current_user
from .db import Base, Session
from .models import User

router = APIRouter(prefix="/api/arena")
STAKES = (10, 50, 100, 250)


class Arena(Base):
    __tablename__ = "arena_demo"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    number: Mapped[int] = mapped_column(default=1)
    deadline: Mapped[int] = mapped_column(default=0)
    players: Mapped[list] = mapped_column(JSON, default=list)
    result: Mapped[dict] = mapped_column(JSON, default=dict)


class Stake(BaseModel):
    number: int = Field(gt=0)
    amount: int = Field(strict=True)


def choose(players):
    ticket = secrets.randbelow(sum(p["amount"] for p in players))
    for player in players:
        ticket -= player["amount"]
        if ticket < 0:
            return player


async def locked(s):
    # A write lock also serializes concurrent joins under SQLite.
    await s.execute(update(Arena).where(Arena.id == 1).values(number=Arena.number))
    return await s.get(Arena, 1)


async def settle():
    async with Session.begin() as s:
        row = await locked(s)
        if not row or not row.players or time.time() < row.deadline:
            return
        refund = len(row.players) == 1
        winner = choose(row.players)
        pot = sum(p["amount"] for p in row.players)
        await wallet.credit(s, winner["uid"], pot * 100,
                            "arena_refund" if refund else "arena_win", str(row.number), demo=True)
        row.result = dict(number=row.number, name=winner["name"], amount=pot, refund=refund)
        row.number += 1
        row.players = []
        row.deadline = 0


async def start():
    async with Session.begin() as s:
        if not await locked(s):
            s.add(Arena(id=1))
    return asyncio.create_task(run())


async def run():
    while True:
        try:
            async with Session() as s:
                row = await s.get(Arena, 1)
                due = row and row.deadline and row.deadline <= time.time()
            if due:
                await settle()
        except Exception:
            logging.exception("Arena settlement failed")
        await asyncio.sleep(1)


@router.get("")
async def state(uid: int = Depends(current_user)):
    async with Session() as s:
        row = await s.get(Arena, 1)
        return dict(number=row.number, remaining=max(0, row.deadline - int(time.time())),
                    players=[dict(name=p["name"], amount=p["amount"], mine=p["uid"] == uid)
                             for p in row.players], result=row.result,
                    balance=await wallet.balance(s, uid, demo=True))


@router.post("")
async def join(bet: Stake, uid: int = Depends(current_user)):
    if bet.amount not in STAKES:
        raise HTTPException(400, "Выберите сумму ставки")
    async with Session.begin() as s:
        row = await locked(s)
        now = int(time.time())
        if row.number != bet.number or (row.deadline and now >= row.deadline):
            raise HTTPException(409, "Раунд завершён")
        if any(p["uid"] == uid for p in row.players):
            raise HTTPException(409, "Вы уже в раунде")
        user = await s.get(User, uid)
        name = user.first_name or "Игрок"
        try:
            await wallet.debit(s, uid, bet.amount * 100, "arena_bet", str(row.number), demo=True)
        except wallet.InsufficientFunds:
            raise HTTPException(400, "Недостаточно демомонет")
        row.players = [*row.players, dict(uid=uid, name=name, amount=bet.amount)]
        if len(row.players) <= 2:
            row.deadline = now + (60 if len(row.players) == 1 else 15)
    return {"ok": True}
