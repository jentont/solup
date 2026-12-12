import { useEffect, useRef, useState } from "react";

import { Arena } from "./Arena";

const menu = [
  ["crash","Краш",2], ["mines","Мины",1], ["tasks","Задания",1], ["arena","Арена",2],
  ["draw","Розыгрыши",3], ["pick","Кирка",1], ["upgrade","Апгрейд",2], ["cases","Кейсы",2],
  ["cascade","Cascade",1], ["slots","777",3], ["boss","Битва с боссом",3],
] as const;

export function WinterMenu({go}: {go:(id:string)=>void}) {
  const [preview,setPreview] = useState<number|null>(null);
  function open(i:number) {
    const id=menu[i][0];
    if(["arena","draw","pick","cascade","boss"].includes(id)) setPreview(i);
    else go(id);
  }
  return <>
    <h1 className="winter-title">Главная</h1>
    <button className="daily" onClick={()=>go("bonus")}><svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#f3f8ff" d="M9 24Q6 16 10 5Q13 3 19 9Q24 7 29 9Q37 2 38 6Q42 18 39 24Z"/>
      <g fill="#132951"><circle cx="17" cy="16" r="2.4"/><circle cx="31" cy="16" r="2.4"/><path d="M21 18h6l-3 3z"/></g>
      <rect x="7" y="24" width="34" height="19" rx="4" fill="#699ede"/>
      <rect x="4" y="22" width="40" height="8" rx="3" fill="#a8d7ff"/>
      <path fill="#fff" d="M21 22h6v21h-6z"/><path stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M13 23h2m18 0h2"/>
    </svg>Ежедневный кейс<span>›</span></button>
    <div className="islands">
      {menu.map(([id,title,width],i)=>{
        const row=i<8 ? Math.floor(i/2) : i===8 ? 2 : i-9;
        return <button key={id} className={`island size-${width} scene-${id}`} onClick={()=>open(i)}>
          <span className={i>=8?"scene strip":"scene"} style={{backgroundPosition:`${i<8?i%2*100:0}% ${row*100/3}%`}}/>
          <b>{title}</b>
        </button>
      })}
    </div>
    {preview!==null && <Preview index={preview} close={()=>setPreview(null)}/>}
  </>;
}

const symbols = ["◆","★","♥","●","✦"];
function freshBoard() {
  const board=Array.from({length:49},roll);
  if (!board.some((_,i)=>group(board,i).size>=5)) {
    const start=Math.floor(Math.random()*5)*7+Math.floor(Math.random()*6);
    for(const delta of [1,7,8,14]) board[start+delta]=board[start];
  }
  return board;
}
const roll = () => Math.floor(Math.random()*symbols.length);
function group(board:number[],start:number) {
  const found=new Set([start]);
  for(const cell of found) {
    for(const next of [cell-7,cell+7,cell-1,cell+1]) {
      if(Math.abs(next%7-cell%7)<=1 && board[next]===board[start]) found.add(next);
    }
  }
  return found;
}

function Cascade() {
  const [board,setBoard]=useState(freshBoard);
  const [score,setScore]=useState(0);
  const [note,setNote]=useState("");
  function select(i:number) {
    const cells=group(board,i);
    if(cells.size<5) return setNote("В этой группе меньше пяти символов");
    const next=board.slice();
    for(let x=0;x<7;x++){
      const column=board.filter((_,j)=>j%7===x && !cells.has(j));
      for(let y=6;y>=0;y--) next[y*7+x]=column.pop()??roll();
    }
    setScore(score+cells.size);
    setBoard(next);
    setNote("");
  }
  return <>
    <p>Нажми на группу из пяти и более одинаковых символов. Считаются только соседи по вертикали и горизонтали.</p>
    <div className="ice-board">{board.map((s,i)=><button key={i} aria-label={symbols[s]} className={"gem gem-"+s} onClick={()=>select(i)}><i/></button>)}</div>
    <p aria-live="polite">Очки {score} {note}</p>
    <button onClick={()=>{setBoard(freshBoard());setNote("")}}>Перемешать</button>
  </>;
}

function Preview({index,close}:{index:number;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [result,setResult]=useState("");
  const [hits,setHits]=useState(0);
  const [id,title]=menu[index];
  useEffect(()=>{ref.current?.showModal()},[]);
  return <dialog className="winter-preview" data-scene={id} ref={ref} onClose={close}>
    <button className="dismiss" aria-label="Закрыть" onClick={close}>×</button>
    <h2>{title}</h2>
    {id==="arena" && <Arena/>}
    {id==="boss" && <section className="boss-fight">
      <div className="boss-head">
        <small>ТРЕНИРОВКА</small>
        <strong>{hits===10?"Победа!":"Ледяной голем"}</strong>
        <div className="boss-life" role="meter" aria-label="Здоровье голема" aria-valuenow={10-hits} aria-valuemin={0} aria-valuemax={10}>
          <div style={{width:(10-hits)*10+"%"}}/><b>♥ {10-hits} / 10</b>
        </div>
      </div>
      <div className="boss-stage">
        {hits===10 ? <i className="hero-art knight"/> : <i key={hits} className={"hero-art golem"+(hits?" hit":"")}/>}
        {hits>0 && hits<10 && <b key={"hit"+hits}>−1</b>}
      </div>
      <div className="battle-panel">
        <div className="battle-line"><span>Солик</span><span>Удары · {hits}</span></div>
        <button className="battle-action" onClick={()=>setHits(h=>h===10?0:h+1)}>{hits===10?"Новый бой":"Ударить лапкой"}</button>
      </div>
    </section>}
    {id!=="arena" && id!=="boss" && <small>Демо без ставок и начислений</small>}
    {id==="cascade" && <Cascade/>}
    {id==="draw" && <><p>Пробный розыгрыш среди 100 билетов. Твой билет № 7.</p><button onClick={()=>{const n=1+Math.floor(Math.random()*100);setResult(n===7?"Твой билет выиграл!":"Победил билет № "+n)}}>Разыграть</button></>}
    {id==="pick" && <><p>Помоги Солику разбить лёд и добыть кристалл.</p><button onClick={()=>{setHits(hits+1);setResult(hits%3===2?"Кристалл найден!":"Лёд треснул · "+(hits%3+1)+" / 3")}}>Ударить киркой</button></>}
    {result && <p aria-live="polite">{result}</p>}
  </dialog>;
}
