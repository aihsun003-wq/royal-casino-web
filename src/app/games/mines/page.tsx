"use client";
import { useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame, actGame, fmt } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


const multiplier = (mines: number, revealed: number) => {
  let m = 1; for (let i = 0; i < revealed; i++) m *= (25 - i) / (25 - mines - i);
  return Math.floor(m * 0.97 * 100) / 100;
};

export default function Mines() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [minesCount, setMinesCount] = useState(3);
  const [round, setRound] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const active = round?.status === "ACTIVE";
  const done = round?.status === "COMPLETED";
  const revealed: number[] = round?.state?.revealed || [];
  const mineCells: number[] = round?.result?.mines || [];
  const mult = round ? multiplier(round.state.minesCount, revealed.length) : 1;

  async function start() {
    setBusy(true); setMsg("");
    try { const d = await playGame("mines", bet, { mines: minesCount }); setRound(d.round); refresh(); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  async function act(action: string, params: any = {}) {
    setBusy(true); setMsg("");
    try { const d = await actGame(round, action, params); setRound(d.round); refresh(); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  return (<div className="mines25">
    <GameHead title="מוקשים" icon="💣" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      {round ? (<>
        <div className="stat-strip">
          <span className="stat">💣 <span className="num">{round.state.minesCount}</span> מוקשים</span>
          <span className="stat">💎 נחשפו <span className="num">{revealed.length}</span></span>
          <span className="stat">מכפיל <span className="num">×{mult.toFixed(2)}</span></span>
          {active && revealed.length > 0 &&
            <span className="stat">משיכה עכשיו: <span className="num">{fmt(Math.floor(round.bet * mult))}</span></span>}
        </div>
        <div className="mines-grid" role="group" aria-label="לוח מוקשים">
          {Array.from({ length: 25 }, (_, i) => {
            const isRevealed = revealed.includes(i);
            const isMine = mineCells.includes(i);
            const hit = done && round.result?.outcome === "mine" && round.result?.cell === i;
            return (
              <button key={i} type="button"
                className={hit ? "mine-hit" : isRevealed ? "revealed" : ""}
                disabled={!active || isRevealed || busy}
                onClick={() => act("reveal", { cell: i })}
                aria-label={`תא ${i + 1}`}>
                {hit ? "💥" : isMine ? "💣" : isRevealed ? "💎" : "✦"}
              </button>
            );
          })}
        </div>
        {done && <ResultBanner bet={round.bet} payout={round.payout} text={
          round.result?.outcome === "mine" ? "💥 פגעת במוקש!"
            : round.result?.outcome === "cleared" ? "👑 ניקית את כל הלוח!" : "💎 משכת בזמן!"} />}
        {active && (
          <button className="big" disabled={busy || !revealed.length} onClick={() => act("cashout")}>
            {revealed.length ? `💰 משוך ${fmt(Math.floor(round.bet * mult))} מטבעות` : "חשוף לפחות תא אחד כדי למשוך"}
          </button>
        )}
      </>) : (
        <div style={{ padding: "22px 0" }}>
          <div style={{ fontSize: 72 }}>💣💎</div>
          <p className="muted" style={{ fontSize: 17 }}>25 תאים. כל יהלום מעלה את המכפיל — אבל מוקש אחד לוקח הכול.</p>
        </div>
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
    </div>
    {!active && (
      <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
        <label style={{ fontWeight: 800, color: "var(--gold3)" }}>
          מספר מוקשים: <span className="num">{minesCount}</span>
          <input type="range" min={1} max={24} value={minesCount}
            onChange={e => setMinesCount(+e.target.value)} />
        </label>
        <div className="quick-row">
          {[1, 3, 5, 10, 20].map(n => (
            <button key={n} type="button" className={minesCount === n ? "" : "ghost"}
              onClick={() => setMinesCount(n)}>{n} 💣</button>
          ))}
        </div>
        <button className="big" disabled={!me || busy || bet < 1} onClick={start}>
          {done ? "🔄 משחק חדש" : "▶ התחל משחק"}
        </button>
      </BetPanel>
    )}
    <GameGuide title="מוקשים"
      steps={[
        "בחר הימור ומספר מוקשים (1–24) ולחץ «התחל משחק» — המוקשים מוטמנים בשרת בלוח של 25 תאים.",
        "לחץ על תא כדי לחשוף אותו: יהלום 💎 מעלה את המכפיל, מוקש 💣 מסיים את המשחק וההימור אבוד.",
        "אחרי כל יהלום אפשר ללחוץ «משוך» ולקחת את ההימור כפול המכפיל הנוכחי — או להסתכן בעוד תא.",
        "יותר מוקשים = מכפילים גדולים יותר בכל חשיפה, אבל סיכוי גבוה יותר לפגוע במוקש.",
      ]}
      paytable={[1, 2, 3, 5, 10].filter(n => n <= 25 - (round?.state?.minesCount ?? minesCount)).map(n => ({
        label: `💎 ${n} יהלומים · ${round?.state?.minesCount ?? minesCount} מוקשים`,
        value: `×${multiplier(round?.state?.minesCount ?? minesCount, n).toFixed(2)}`,
      }))}
      note="הטבלה מתעדכנת לפי מספר המוקשים שבחרת. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
