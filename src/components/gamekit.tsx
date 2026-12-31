"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { HelpButton } from "./help";
import { api, idem } from "./api";
import { sfx } from "./sound";
import { fmt, setGlobalBalance } from "./shell";

export { fmt };
export const CHIPS = [10, 25, 50, 100, 500, 1000, 5000];

export function useMe() {
  const [me, setMe] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const refresh = async () => {
    try { const d = await api("/api/auth/me"); setMe(d.user); setGlobalBalance(d.user.balance); }
    catch { setMe(null); }
    setLoaded(true);
  };
  useEffect(() => { refresh(); }, []);
  return { me, loaded, refresh, setMe };
}

export function GameHead({ title, icon }: { title: string; icon: string }) {
  const pathname = usePathname() || "";
  const gameKey = pathname.split("/").filter(Boolean).pop() || "";
  return (
    <div className="game-head">
      <Link className="btn ghost back-btn" href="/games">→ משחקים</Link>
      <h1>{icon} {title}</h1>
      <HelpButton topicKey={gameKey} />
    </div>
  );
}

export function LoginNote() {
  return (
    <div className="panel login-note">
      <p style={{ fontSize: 18 }}>כדי לשחק צריך להתחבר לחשבון שלך.</p>
      <p className="muted">אותו חשבון ואותה יתרה גם בבוט ה-Telegram.</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <Link className="btn" href="/login">התחברות</Link>
        <Link className="btn ghost" href="/register">הרשמה</Link>
      </div>
    </div>
  );
}

export function ChipRow({ value, onPick }: { value: number; onPick: (c: number) => void }) {
  return (
    <div className="chips" role="group" aria-label="בחירת צ׳יפ">
      {CHIPS.map(c => (
        <button key={c} type="button" className={`chip-btn chip-${c} ${value === c ? "sel" : ""}`}
          onClick={() => { sfx("chip"); onPick(c); }} aria-pressed={value === c}>
          {c >= 1000 ? `${c / 1000}K` : c}
        </button>
      ))}
    </div>
  );
}

export function BetPanel({ bet, setBet, balance, children }: {
  bet: number; setBet: (n: number) => void; balance?: number | null; children?: React.ReactNode;
}) {
  return (
    <div className="panel">
      <div className="bet-row">
        <label style={{ fontWeight: 800, color: "var(--gold3)" }}>סכום הימור
          <input type="number" inputMode="numeric" min={1} value={bet || ""}
            onChange={e => setBet(Math.max(0, Math.floor(+e.target.value || 0)))} />
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="ghost" onClick={() => setBet(Math.max(1, Math.floor(bet / 2)))}>½</button>
          <button type="button" className="ghost" onClick={() => setBet(bet * 2)}>×2</button>
        </div>
        {balance != null && <span className="muted">יתרה: <b className="num">{fmt(balance)}</b></span>}
      </div>
      <ChipRow value={bet} onPick={setBet} />
      {children}
    </div>
  );
}

const CONFETTI_COLORS = ["#f5d76e", "#d4af37", "#fff3c4", "#2fbf71", "#e0234a"];
export function ResultBanner({ bet, payout, text, balanceAfter }: {
  bet: number; payout: number; text: React.ReactNode; balanceAfter?: number | null;
}) {
  const net = payout - bet;
  useEffect(() => { sfx(net > 0 ? "win" : net < 0 ? "lose" : "click"); }, [bet, payout]); // eslint-disable-line
  const cls = net > 0 ? "win" : net < 0 ? "lose" : "push";
  return (
    <div className={`result-banner ${cls} ${net > 0 ? "confetti" : ""}`} role="status">
      {net > 0 && Array.from({ length: 26 }, (_, i) => (
        <i key={i} aria-hidden="true" style={{
          left: `${(i * 37) % 100}%`,
          background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          animationDelay: `${(i % 9) * 0.09}s`,
        }} />
      ))}
      {text}
      <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
        הימור <span className="num">{fmt(bet)}</span> · תשלום <span className="num">{fmt(payout)}</span>
        {" · "}{net > 0 ? <>רווח <span className="num">+{fmt(net)}</span> 🎉</>
          : net < 0 ? <>הפסד <span className="num">{fmt(net)}</span></> : "ההימור הוחזר"}
        {balanceAfter != null && <> · יתרה: <span className="num">{fmt(balanceAfter - net)}</span> ← <span className="num">{fmt(balanceAfter)}</span></>}
      </div>
    </div>
  );
}

/** POST a game action; updates header balance; returns {round,balance}. */
export async function playGame(game: string, bet: number, params: any = {}) {
  sfx("spin");
  const d = await api("/api/games", { game, bet, params, idempotencyKey: idem() });
  if (d.balance !== undefined) setGlobalBalance(d.balance);
  return d;
}
export async function actGame(round: any, action: string, params: any = {}) {
  sfx("click");
  const d = await api("/api/games", { game: round.game, action, roundId: round.id, params });
  try { const me = await api("/api/auth/me"); setGlobalBalance(me.user.balance); d.balance = me.user.balance; } catch {}
  return d;
}
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
