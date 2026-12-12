import { Tournament } from "./pages/Tournament";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, authHeader, fmt, haptic, isDemo, Me, setDemoMode, tg } from "./api";
import { Home } from "./pages/Home";
import { Cases } from "./pages/Cases";
import { Upgrade } from "./pages/Upgrade";
import { Crash } from "./pages/Crash";
import { Mines } from "./pages/Mines";
import { Tower } from "./pages/Tower";
import { Wheel } from "./pages/Wheel";
import { Plinko } from "./pages/Plinko";
import { Dice } from "./pages/Dice";
import { Limbo } from "./pages/Limbo";
import { Coinflip } from "./pages/Coinflip";
import { Roulette } from "./pages/Roulette";
import { HiLo } from "./pages/HiLo";
import { Blackjack } from "./pages/Blackjack";
import { Slots } from "./pages/Slots";
import { Keno } from "./pages/Keno";
import { Rps } from "./pages/Rps";
import { Profile } from "./pages/Profile";
import { Deposit } from "./components/Deposit";
import { Wallet } from "./components/Wallet";

import { Avatar } from "./components/ui";

type Ctx = {
  me: Me | null;
  refresh: () => Promise<void>;
  setBalance: (b: number) => void;
  toast: (text: string, kind?: "ok" | "err") => void;
  openDeposit: () => void;
  demo: boolean;
  go: (tab: string) => void;
  dark: boolean;
  toggleTheme: () => void;
};

const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);

const TABS = [
  { id: "home", label: "Главная", icon: <>
    <path opacity=".38" d="M2 11 0 1q0-2 3 0l5 4q4-3 8 0l5-4q3-2 3 0l-2 10v10q0 3-3 3H5q-3 0-3-3Z"/>
    <path d="M8 23v-5a4 4 0 0 1 8 0v5ZM3 4l3 2-2 1Zm18 0-3 2 2 1Z"/>
  </> },
  { id: "tasks", label: "Задания", icon: <>
    <rect opacity=".38" x="1" y="3" width="22" height="21" rx="5"/>
    <rect x="7" width="10" height="5" rx="2.5"/>
    <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m5 11 1.5 1.5 2.5-3M13 11h5M5 17l1.5 1.5 2.5-3M13 17h5"/>
  </> },
  { id: "top", label: "Топ турниров", icon: <>
    <path opacity=".38" d="M0 21V10q0-3 3-3h5v17H3q-3 0-3-3M16 13h5q3 0 3 3v5q0 3-3 3h-5Z"/>
    <path d="M7.5 24V3q0-3 3-3h3q3 0 3 3v21Z"/>
  </> },
  { id: "profile", label: "Профиль", icon: <>
    <path opacity=".38" d="M1 10 0 1q0-2 3 0l5 4q4-2 8 0l5-4q3-2 3 0l-1 9a11.2 11.2 0 1 1-22 0"/>
    <circle cx="12" cy="10" r="4.5"/>
    <path d="M5 19q7 6 14 0-7-6-14 0M3 4l3 2-2 1Zm18 0-3 2 2 1Z"/>
  </> },
] as const;

function BottomNav({active, go}: {active: Tab, go: (id: Tab) => void}) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let timer: number;
    const scroll = () => {
      setCompact(window.scrollY > 8);
      clearTimeout(timer);
      timer = window.setTimeout(() => setCompact(false), 600);
    };
    window.addEventListener("scroll", scroll, {passive:true});
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return <nav className={compact ? "tabbar glass-nav compact" : "tabbar glass-nav"} aria-label="Навигация">
    <span className="nav-slide" aria-hidden="true" style={{transform:`translateX(${TABS.findIndex(t=>t.id===active)*100}%)`}} />
    {TABS.map(t => (
      <button key={t.id} aria-label={t.label} title={t.label} aria-current={active === t.id ? "page" : undefined} onClick={() => go(t.id)}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{t.icon}</svg>
      </button>
    ))}
  </nav>;
}

const GAME_TABS = ["cases", "upgrade", "crash", "mines", "tower", "wheel", "plinko", "dice", "limbo", "coinflip", "roulette", "hilo", "blackjack", "slots", "keno", "rps"] as const;
type Tab = (typeof TABS)[number]["id"] | (typeof GAME_TABS)[number];

export function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [profileView, setProfileView] = useState<"inv" | "fair">("inv");
  const [splash, setSplash] = useState(true);
  const [demo, setDemo] = useState(isDemo());
  // заставка с логотипом держится не меньше 0,9 с, даже если данные пришли сразу
  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 900);
    return () => clearTimeout(t);
  }, []);
  const [deposit, setDeposit] = useState(false);
  const [wallet, setWallet] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; kind: string } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/me"));
    } catch (e: any) {
      setAuthError(e.message);
    }
  }, []);

  const toast = useCallback((text: string, kind: "ok" | "err" = "ok") => {
    setToastMsg({ text, kind });
    setTimeout(() => setToastMsg(null), 2800);
  }, []);

  useEffect(() => {
    tg?.ready();
    tg?.expand();
    // На телефоне — на весь экран, без шапки Telegram; свайп вниз не закрывает приложение
    if (["ios", "android"].includes(tg?.platform) && tg?.isVersionAtLeast?.("8.0")) {
      try { tg.requestFullscreen(); } catch { /* старый клиент */ }
    }
    if (tg?.isVersionAtLeast?.("7.7")) tg.disableVerticalSwipes();
    refresh();
  }, [refresh]);

  // Тема: «auto» — как в Telegram (или в системе), иначе выбор игрока из шапки
  const [theme, setTheme] = useState<string>(() => {
    try {
      return localStorage.getItem("theme") || "auto";
    } catch {
      return "auto";
    }
  });
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const apply = () => {
      // telegram-web-app.js есть и в обычном браузере, поэтому смотрим на initData
      const system = tg?.initData ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      const d = theme === "auto" ? system : theme === "dark";
      document.body.classList.toggle("dark", d);
      setDark(d);
      const bg = d ? "#090A16" : "#F3F4FA";
      tg?.setHeaderColor?.(bg);
      tg?.setBackgroundColor?.(bg);
    };
    apply();
    tg?.onEvent?.("themeChanged", apply);
    return () => tg?.offEvent?.("themeChanged", apply);
  }, [theme]);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    setTheme(next);
    haptic();
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* приватный режим браузера */
    }
  };

  // Кнопка «Назад» Telegram возвращает на главную
  useEffect(() => {
    const back = tg?.BackButton;
    if (!back) return;
    const onBack = () => setTab("home");
    if (tab === "home") back.hide();
    else back.show();
    back.onClick(onBack);
    return () => back.offClick(onBack);
  }, [tab]);

  if (!authHeader) {
    return <div className="center-msg">Откройте приложение через Telegram-бота</div>;
  }
  if (authError && !me) {
    return <div className="center-msg">{authError}</div>;
  }
  if (!me || splash) {
    return (
      <div className="boot">
        <img className="boot-logo" src="/brand/solup-word-dark.svg" alt="SolUP" />
        <div className="boot-hand">загружаем подарки…</div>
        <div className="boot-bar"><i /></div>
      </div>
    );
  }

  const go = (t: string) => {
    setProfileView(t === "fair" ? "fair" : "inv");
    if (t === "bonus") setTab("cases");
    else if (t === "ref" || t === "fair") setTab("profile");
    else setTab(t as Tab);
    window.scrollTo(0, 0);
  };

  const switchDemo = (on: boolean) => {
    if (on === demo) return;
    setDemoMode(on);
    setDemo(on);
    haptic();
  };
  const refillDemo = async () => {
    const r = await api("/demo/refill", {});
    setMe((m) => (m ? { ...m, demo_balance: r.balance } : m));
    haptic("success");
    toast("Демо-баланс пополнен");
  };

  // Страницы видят баланс текущего режима в me.balance и ничего не знают о демо
  const shownMe = me && demo ? { ...me, balance: me.demo_balance } : me;
  const ctx: Ctx = {
    me: shownMe,
    refresh,
    setBalance: (b) => setMe((m) => (m ? (demo ? { ...m, demo_balance: b } : { ...m, balance: b }) : m)),
    toast,
    openDeposit: () => (demo ? refillDemo() : setDeposit(true)),
    demo,
    go,
    dark,
    toggleTheme,
  };

  const navTab = (GAME_TABS as readonly string[]).includes(tab) ? "home" : tab;

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app winter" data-screen={tab}>
        <header className="topbar">
          <svg className="solik" viewBox="0 0 64 56" aria-hidden="true"><path fill="white" stroke="#122446" strokeWidth="2" d="M6 29 Q3 18 7 5 Q10 2 22 11 Q31 8 42 11 Q55 0 57 5 Q61 17 58 29 C64 59 0 59 6 29Z"/><g fill="#0b1b39" className="blink">{[21,43].map(x=><g key={x}><circle cx={x} cy="29" r="7"/><circle fill="white" cx={x+2} cy="27" r="2"/></g>)}</g><path fill="none" stroke="#0b1b39" strokeWidth="2" strokeLinecap="round" d="M28 36q2 4 4 0q2 4 4 0M4 33l8 1M4 39l8-2M52 34l8-1M52 37l8 2"/></svg>
          <button className="brand" onClick={() => go("home")} aria-label="SolUP">
            <img className="logo logo--light" src="/brand/solup-word-light.svg" alt="SolUP" />
            <img className="logo logo--dark" src="/brand/solup-word-dark.svg" alt="SolUP" />
          </button>
          <div className="top-right">
          <button className="balance" onClick={() => setWallet(true)}>
            <i className="coin" />
            <span className="balance-value">{shownMe ? fmt(shownMe.balance) : "—"}</span>
            {demo && <span className="balance-tag">демо</span>}
          </button>
          <button className="topup" onClick={ctx.openDeposit} aria-label="Пополнить">+</button>
          <button className="top-avatar" onClick={() => go("profile")} aria-label="Профиль">
            <Avatar id={me.id} name={me.first_name} />
          </button>
          </div>
        </header>

        <main className="content" key={tab + String(demo)}>
          {(tab === "home" || tab === "tasks") && <Home go={go} tasksOnly={tab==="tasks"} />}
          {tab === "top" && <Tournament demo={demo} />}
          {tab === "cases" && <Cases />}
          {tab === "upgrade" && <Upgrade />}
          {tab === "crash" && <Crash />}
          {tab === "mines" && <Mines />}
          {tab === "tower" && <Tower />}
          {tab === "wheel" && <Wheel />}
          {tab === "plinko" && <Plinko />}
          {tab === "dice" && <Dice />}
          {tab === "limbo" && <Limbo />}
          {tab === "coinflip" && <Coinflip />}
          {tab === "roulette" && <Roulette />}
          {tab === "hilo" && <HiLo />}
          {tab === "blackjack" && <Blackjack />}
          {tab === "slots" && <Slots />}
          {tab === "keno" && <Keno />}
          {tab === "rps" && <Rps />}
          {tab === "profile" && <Profile key={profileView} initialView={profileView} />}
        </main>
        <BottomNav active={navTab} go={go} />
        {deposit && <Deposit onClose={() => setDeposit(false)} />}
        {wallet && me && (
          <Wallet
            me={me}
            demo={demo}
            onDemo={switchDemo}
            onDeposit={() => { setWallet(false); setDeposit(true); }}
            onRefill={refillDemo}
            onClose={() => setWallet(false)}
          />
        )}
        {toastMsg && <div className={`toast ${toastMsg.kind}`}>{toastMsg.text}</div>}
      </div>
    </AppCtx.Provider>
  );
}
