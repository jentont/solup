import { useState } from "react";

const modes = ["Общий", "PVP", "777"];
const examples = [
  ["Солик", "Луна", "Снежок", "Иней", "Пломбир", "Скай"],
  ["Скай", "Солик", "Луна", "Пломбир", "Снежок", "Иней"],
  ["Иней", "Снежок", "Скай", "Луна", "Солик", "Пломбир"],
];
const gifts = ["algorithmcup", "astralshard", "bunnymuffin"];

export function Tournament({demo}: {demo:boolean}) {
  const [mode, setMode] = useState(0);
  const players = examples[mode];
  return <>
    <h1 className="winter-title">Топ турниров</h1>
    <div className="winter-switch">
      {modes.map((name,i) => <button key={name} aria-pressed={mode===i} onClick={()=>setMode(i)}>{name}</button>)}
    </div>
    {!demo ? <p className="winter-empty">В категории «{modes[mode]}» пока нет турниров</p> : <>
      <div className="winter-podium">
        {[1,0,2].map(i=><div key={i}>
          {players[i]}
          <img src={`/gifts/${gifts[i]}.webp`} alt=""/>
          <strong>{i+1}</strong>
        </div>)}
      </div>
      <p className="winter-empty">Демонстрационный рейтинг</p>
      <ol className="winter-ranks" start={4}>
        {players.slice(3).map(name=><li key={name}>{name}</li>)}
      </ol>
    </>}
  </>;
}
