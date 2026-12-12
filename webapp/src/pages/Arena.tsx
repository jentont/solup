import { useEffect, useState } from "react";
import { api, fmt } from "../api";
import { useApp } from "../App";

type Round = {
  number: number;
  balance: number;
  remaining: number;
  players: { name: string; amount: number; mine: boolean }[];
  result: { number?: number; refund?: boolean; name?: string; amount?: number };
};

export function Arena() {
  const { refresh } = useApp();
  const [round, setRound] = useState<Round>();
  const [amount, setAmount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let closed = false;
    let timer: number;
    let previous: number | undefined;
    async function poll() {
      try {
        const next = await api<Round>("/arena");
        if (closed) return;
        if (previous !== next.balance) void refresh();
        previous = next.balance;
        setRound(next);
        setOffline(false);
        if (next.players.some(p => p.mine)) setBusy(false);
      } catch {
        if (!closed) setOffline(true);
      }
      if (!closed) timer = window.setTimeout(poll, 1000);
    }
    void poll();
    return () => { closed = true; clearTimeout(timer); };
  }, [refresh]);

  if (!round) return <p>{offline ? "Восстанавливаем связь…" : "Загрузка…"}</p>;
  const { players, remaining, result, number } = round;
  const bank = players.reduce((sum,p) => sum + p.amount, 0);
  const mine = players.find(p => p.mine);
  const chance = (value:number) => (100*value/bank).toLocaleString("ru",{maximumFractionDigits:2})+"%";
  const refill = !mine && round.balance < amount * 100;
  async function join() {
    setBusy(true);
    setError("");
    try {
      if (refill) {
        const data = await api<{balance:number}>("/demo/refill", {});
        setRound(current => current && {...current, balance:data.balance});
      } else {
        await api("/arena", { number, amount });
        setRound(await api<Round>("/arena"));
      }
      void refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }
  return <section className="arena-round">
    <div className="battle-line"><span>Раунд №{number}</span><span>Демо · {fmt(round.balance)} ★</span></div>
    <div className="arena-pot">Банк · {bank} ★</div>
    <i className="hero-art knight"/>
    <div className="battle-panel">
      <strong>{!bank ? "Ожидаем игроков" : players.length===1 ? "До возврата · "+remaining+" с" : "До розыгрыша · "+remaining+" с"}</strong>
      <p>Шанс победы равен доле ставки в банке. Победитель получает весь банк.</p>
      {!mine && <div className="star-options">{[10,50,100,250].map(n=>
        <button key={n} aria-pressed={amount===n} onClick={()=>setAmount(n)}>{n} ★</button>)}</div>}
      <button className="battle-action" disabled={busy || offline || !!mine || (!!bank && !remaining)} onClick={join}>
        {offline ? "Восстанавливаем связь…" : mine ? players.length===1 ? "Ждём соперника" : "Твой шанс · "+chance(mine.amount) : busy ? "Подождите…" : refill ? "Пополнить демобаланс бесплатно" : "Войти за "+amount+" ★"}
      </button>
      {error && !mine && <p role="alert">{error}</p>}
      <div className="battle-line"><span>Игроки · {players.length}</span><span>Ставка / шанс</span></div>
      {players.map((p,i)=><div className="battle-line participant" key={i}>
        <span>{p.mine?"Ты":p.name}</span><b>{p.amount} ★ · {chance(p.amount)}</b>
      </div>)}
      {result.number && <p>№{result.number} · {result.refund?"Возврат":result.name+" выиграл(а)"} · {result.amount} ★</p>}
    </div>
  </section>;
}
