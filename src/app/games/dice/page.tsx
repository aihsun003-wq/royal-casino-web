"use client";
import { useEffect, useRef, useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame, fmt } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


export default function Dice() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [target, setTarget] = useState(50);
  const [display, setDisplay] = useState<number | null>(null);
  const [round, setRound] = useState<any>(null);
  const [rolling, setRolling] = useState(false);
  const [msg, setMsg] = useState("");
  const timer = useRef<any>(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const chance = 101 - target;
  const mult = Math.floor((97 / chance) * 100) / 100;

  async function roll() {
    if (rolling) return;
    setMsg(""); setRound(null); setRolling(true);
    timer.current = setInterval(() => setDisplay(1 + Math.floor(Math.random() * 100)), 70);
    try {
      const d = await playGame("dice", bet, { target });
      await new Promise(r => setTimeout(r, 850));
      clearInterval(timer.current);
      setDisplay(d.round.result.roll); setRound(d.round); refresh();
    } catch (e: any) { clearInterval(timer.current); setMsg(e.message); }
    setRolling(false);
  }

  return (<div className="dice25">
    <GameHead title="קוביות" icon="🎲" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      <div className={`dice-orb ${rolling ? "rolling" : ""}`} aria-hidden>🎲</div>
      <div className="dice-stage-num num">{display ?? "—"}</div>
      <p className="muted">הטלה בין 1 ל־100 · זוכים אם התוצאה {target} ומעלה</p>
      <div className="dice-bar" style={{ ["--lose" as any]: `${target - 1}%` }}>
        {display !== null && <span className="marker" style={{ left: `${display}%` }} />}
      </div>
      <div className="stat-strip">
        <span className="stat">יעד <span className="num">{target}+</span></span>
        <span className="stat">סיכוי <span className="num">{chance}%</span></span>
        <span className="stat">מכפיל <span className="num">×{mult.toFixed(2)}</span></span>
        <span className="stat">תשלום אפשרי <span className="num">{fmt(Math.floor(bet * mult))}</span></span>
      </div>
      {round && !rolling && (
        <ResultBanner bet={round.bet} payout={round.payout}
          text={round.payout > 0 ? `🎉 יצא ${round.result.roll} — מעל היעד!` : `יצא ${round.result.roll} — מתחת ליעד ${target}`} />
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
    </div>
    <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
      <label style={{ fontWeight: 800, color: "var(--gold3)" }}>
        יעד: <span className="num">{target}</span> ומעלה
        <input type="range" min={2} max={98} value={target} onChange={e => setTarget(+e.target.value)} />
      </label>
      <div className="quick-row">
        {[25, 50, 75, 90].map(t => (
          <button key={t} type="button" className={target === t ? "" : "ghost"} onClick={() => setTarget(t)}>
            {t}+
          </button>
        ))}
      </div>
      <button className="big" disabled={!me || rolling || bet < 1} onClick={roll}>
        {rolling ? "🎲 מתגלגל…" : "🎲 הטל!"}
      </button>
    </BetPanel>
    <GameGuide title="קוביות"
      steps={[
        "בחר הימור וגרור את היעד: המספר שממנו ומעלה אתה זוכה (2–98).",
        "לחץ «הטל!» — השרת מגריל מספר בין 1 ל־100.",
        "יצא היעד או יותר? זכית בהימור כפול המכפיל. יצא פחות? ההימור אבוד.",
        "יעד גבוה = סיכוי קטן אבל מכפיל גדול; יעד נמוך = סיכוי גדול ומכפיל קטן.",
      ]}
      paytable={[25, 50, 75, 90, 98].map(t => ({
        label: `יעד ${t}+ · סיכוי ${101 - t}%`,
        value: `×${(Math.floor((97 / (101 - t)) * 100) / 100).toFixed(2)}`,
      })).concat([{ label: `היעד שלך עכשיו: ${target}+`, value: `×${mult.toFixed(2)}` }])}
      note="המכפיל מחושב לפי הסיכוי (יתרון בית של כ־3%). מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
