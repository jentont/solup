import { useEffect, useState } from "react";
import { api } from "../api";
import { useApp } from "../App";
import { WinterMenu } from "./WinterMenu";
import { LiveFeed } from "../components/LiveFeed";
import { Footer } from "../components/Footer";
import { GameArt } from "../components/GameArt";
import { SecTitle } from "../components/ui";

// Обложка каждой игры — компонент GameArt: предмет игры и NFT-подарки вокруг
type Game = { tab: string; title: string; tag?: string };

const GAMES: Game[] = [
  { tab: "crash", title: "Краш" },
  { tab: "cases", title: "Кейсы" },
  { tab: "upgrade", title: "Апгрейд" },
  { tab: "slots", title: "Слоты", tag: "NEW" },
  { tab: "mines", title: "Мины" },
  { tab: "wheel", title: "Колесо", tag: "NEW" },
  { tab: "tower", title: "Башня", tag: "NEW" },
  { tab: "blackjack", title: "Блэкджек", tag: "NEW" },
  { tab: "plinko", title: "Плинко", tag: "NEW" },
  { tab: "roulette", title: "Рулетка", tag: "NEW" },
  { tab: "dice", title: "Дайс", tag: "NEW" },
  { tab: "limbo", title: "Лимбо", tag: "NEW" },
  { tab: "hilo", title: "Hi-Lo", tag: "NEW" },
  { tab: "keno", title: "Кено", tag: "NEW" },
  { tab: "coinflip", title: "Монетка", tag: "NEW" },
  { tab: "rps", title: "Камень-ножницы", tag: "NEW" },
];

// Баннер: ролик «рулетка → апгрейд» без звука по кругу; нажатие открывает апгрейд
function PromoVideo({ go }: { go: (tab: string) => void }) {
  return (
    <button className="promo-video" onClick={() => go("upgrade")} aria-label="Апгрейд">
      <video src="/promo/upgrade.mp4" poster="/promo/upgrade.jpg" autoPlay muted loop playsInline preload="auto" />
    </button>
  );
}

export function Home({ go, tasksOnly }: { tasksOnly?: boolean; go: (tab: string) => void }) {
  const { me } = useApp();
  const [online, setOnline] = useState<Record<string, number>>({});

  useEffect(() => {
    const load = () => api("/online").then(setOnline).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  return (
    <div>
      {!tasksOnly && <>
      <WinterMenu go={go} />
      <details className="more-games"><summary>Другие игры</summary>
      <LiveFeed />
      <div className="games">
        {GAMES.filter(g => !["crash","cases","mines","upgrade","slots"].includes(g.tab)).map((g) => (
          <button key={g.tab} className={`gtile hue-${g.tab}`} onClick={() => go(g.tab)}>
            <span className="rays" />
            <span className="gtile-floor" />
            <GameArt id={g.tab} />
            {(online[g.tab] ?? 0) > 0 ? (
              <span className="online"><i />{online[g.tab]} играют</span>
            ) : g.tag ? <span className="gtile-tag">{g.tag}</span> : null}
            <span className="gtile-title">{g.title}</span>
          </button>
        ))}
      </div>

      <PromoVideo go={go} />
      </details></>}
      {tasksOnly ? <GoalPath go={go}/> : <>
        <SecTitle title="Бонусы" />
        <div className="snow-bonuses">
          {[
            ["case-artwork","Ежедневный кейс","Бесплатно раз в 24 часа","bonus"],
            ["friend-artwork","Приглашай друзей",`${me?.referral_percent ?? 5}% с каждого их пополнения`,"ref"],
            ["gift-artwork","Инвентарь","Продать или вывести подарки","profile"]
          ].map(([art,title,hint,id])=><button key={id} onClick={()=>go(id)}>
            <i className={`solik-art ${art}`}/><span><b>{title}</b><small>{hint}</small></span>›
          </button>)}
        </div>
      </>}
      <Footer go={go} />
    </div>
  );
}

function GoalPath({go}:{go:(id:string)=>void}) {
  const {me} = useApp();
  const [inventory,setInventory] = useState<boolean|null>(null);
  useEffect(()=>{
    api<{status:string}[]>("/inventory").then(items=>setInventory(items.some(item=>item.status==="owned"))).catch(()=>setInventory(null));
  },[]);
  const goals = [
    {name:"Открой ежедневный кейс", hint:"Бесплатно раз в 24 часа", id:"bonus", action:"К кейсу", done:!!me?.bonus_available_at && Date.parse(me.bonus_available_at)>Date.now()},
    {name:"Собери первый подарок", hint:"Проверь свой инвентарь", id:"profile", action:"В инвентарь", done:inventory},
    {name:"Пригласи друга", hint:"Приглашений — "+(me?.referrals ?? 0), id:"ref", action:"К приглашениям", done:!!me?.referrals},
  ];
  const active = goals.findIndex(g=>!g.done);
  return <>
    <h1 className="winter-title">Задания</h1>
    <div className="path-head">Путь Солика <span>{goals.filter(g=>g.done).length} / {goals.length}</span></div>
    <ol className="path-list">
      {goals.map((goal,i)=><li key={goal.id} className={goal.done?"done":i===active?"current":""}>
        {i<goals.length-1 && <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 0 C10 65 90 35 90 100" fill="none" stroke="#addefe" strokeWidth="2" strokeDasharray="5 6" vectorEffect="non-scaling-stroke"/></svg>}
        <span className="path-node">{goal.done?"✓":i+1}</span>
        <div className="path-card">
          <b>{goal.name}</b><small>{goal.done?"Выполнено":goal.hint}</small>
          <button onClick={()=>go(goal.id)}>{goal.action}</button>
        </div>
      </li>)}
    </ol>
  </>;
}
