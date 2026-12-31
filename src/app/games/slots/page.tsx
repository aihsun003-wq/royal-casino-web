"use client";
import { useEffect, useRef, useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame, sleep } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


const SYMBOLS = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"];
export default function Slots() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [reels, setReels] = useState<string[]>(["7️⃣", "💎", "⭐"]);
  const [rolling, setRolling] = useState<boolean[]>([false, false, false]);
  const [round, setRound] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const timer = useRef<any>(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const busy = rolling.some(Boolean);

  async function spin() {
    if (busy) return;
    setMsg(""); setRound(null); setRolling([true, true, true]);
    timer.current = setInterval(() =>
      setReels(r => r.map((s, i) => rollingRef.current[i] ? SYMBOLS[Math.floor(Math.random() * 6)] : s)), 80);
    try {
      const d = await playGame("slots", bet);
      const final: string[] = d.round.result.reels;
      for (let i = 0; i < 3; i++) {
        await sleep(650 + i * 420);
        rollingRef.current[i] = false;
        setRolling([...rollingRef.current]);
        setReels(r => r.map((s, j) => j === i ? final[i] : s));
      }
      clearInterval(timer.current);
      setReels(final); setRound(d.round); refresh();
    } catch (e: any) {
      clearInterval(timer.current); rollingRef.current = [false, false, false];
      setRolling([false, false, false]); setMsg(e.message);
    }
  }
  const rollingRef = useRef<boolean[]>([false, false, false]);
  useEffect(() => { rollingRef.current = rolling; }, [rolling]);

  return (<div className="slots25">
    <GameHead title="מכונת מזל" icon="🎰" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      <div className="reels" aria-label="גלגלי מכונת המזל">
        {reels.map((s, i) => <div key={i} className={`reel ${rolling[i] ? "rolling" : ""}`}>{s}</div>)}
      </div>
      {round && !busy && (
        <ResultBanner bet={round.bet} payout={round.payout} text={
          round.analysis?.multiplier >= 10 ? `👑 שלושה זהים! ×${round.analysis.multiplier}`
            : round.payout > 0 ? "🎉 זוג! ×2" : "אין התאמה הפעם"} />
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
      <div className="stat-strip">
        <span className="stat">🍒🍒🍒 ×10</span><span className="stat">🔔🔔🔔 ×25</span>
        <span className="stat">💎💎💎 ×100</span><span className="stat">7️⃣7️⃣7️⃣ ×250</span>
        <span className="stat">כל זוג ×2</span>
      </div>
    </div>
    <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
      <button className="big" disabled={!me || busy || bet < 1} onClick={spin}>
        {busy ? "🎰 מסתובב…" : "🎰 סובב!"}
      </button>
    </BetPanel>
    <GameGuide title="מכונת מזל"
      steps={[
        "בחר סכום הימור ולחץ «סובב!».",
        "שלושת הגלגלים נעצרים אחד אחרי השני — התוצאה נקבעת בשרת ברגע הלחיצה.",
        "שלושה סמלים זהים משלמים לפי הטבלה; כל זוג זהה (בכל מיקום) משלם ×2.",
      ]}
      paytable={[
        { label: "🍒🍒🍒 דובדבנים", value: "×10" },
        { label: "🍋🍋🍋 לימונים", value: "×15" },
        { label: "🔔🔔🔔 פעמונים", value: "×25" },
        { label: "⭐⭐⭐ כוכבים", value: "×50" },
        { label: "💎💎💎 יהלומים", value: "×100" },
        { label: "7️⃣7️⃣7️⃣ שביעיות", value: "×250" },
        { label: "כל זוג זהה", value: "×2" },
        { label: "אין התאמה", value: "×0" },
      ]}
      note="כל התשלומים כוללים את ההימור המקורי. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
