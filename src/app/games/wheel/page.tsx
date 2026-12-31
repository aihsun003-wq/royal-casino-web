"use client";
import { useRef, useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame, sleep } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


const SEGMENTS = [0, 2, 0, 3, 0, 2, 5, 0, 2, 10];
const COLORS: Record<number, string> = { 0: "#26221a", 2: "#145c33", 3: "#1c4e89", 5: "#4b2a7a", 10: "#b3122e" };
const STEP = 360 / SEGMENTS.length;
function wedge(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

export default function Wheel() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [round, setRound] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const rotRef = useRef(0);
  const C = 200, R = 190;

  async function spin() {
    if (spinning) return;
    setSpinning(true); setMsg(""); setRound(null);
    try {
      const d = await playGame("wheel", bet);
      const idx = d.round.result.segment as number;
      const target = Math.ceil(rotRef.current / 360) * 360 + 360 * 5 + (360 - idx * STEP) % 360;
      rotRef.current = target; setRotation(target);
      await sleep(4800);
      setRound(d.round); refresh();
    } catch (e: any) { setMsg(e.message); }
    setSpinning(false);
  }

  return (<div className="wheel25">
    <GameHead title="גלגל מזל" icon="🎯" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      <div className="wheel-wrap">
        <div className="wheel-pointer" />
        <svg viewBox="0 0 400 400" role="img" aria-label="גלגל מזל">
          <circle cx={C} cy={C} r={198} fill="#2a1e0c" stroke="#d4af37" strokeWidth="4" />
          <g className="wheel-rotor-slow" style={{ transform: `rotate(${rotation}deg)` }}>
            {SEGMENTS.map((m, i) => (
              <g key={i}>
                <path d={wedge(C, C, R, i * STEP - STEP / 2, i * STEP + STEP / 2)}
                  fill={COLORS[m]} stroke="#d4af37" strokeWidth="1.5" />
                <text x={C} y={C - R + 42} fill="#fff" fontSize="21" fontWeight="900" textAnchor="middle"
                  transform={`rotate(${i * STEP} ${C} ${C})`}>{m === 0 ? "0" : `×${m}`}</text>
              </g>
            ))}
            <circle cx={C} cy={C} r="46" fill="#171208" stroke="#d4af37" strokeWidth="3" />
            <text x={C} y={C + 11} textAnchor="middle" fontSize="32">👑</text>
          </g>
        </svg>
      </div>
      {round && !spinning && (
        <ResultBanner bet={round.bet} payout={round.payout}
          text={round.result.multiplier > 0 ? `🎉 עצר על ×${round.result.multiplier}!` : "עצר על 0"} />
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
      <p className="muted">מקטעים: 0 · ×2 · ×3 · ×5 · ×10 — התוצאה נקבעת בשרת, הגלגל עוצר בדיוק עליה.</p>
    </div>
    <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
      <button className="big" disabled={!me || spinning || bet < 1} onClick={spin}>
        {spinning ? "🎯 מסתובב…" : "🎯 סובב את הגלגל!"}
      </button>
    </BetPanel>
    <GameGuide title="גלגל מזל"
      steps={[
        "בחר סכום הימור ולחץ «סובב את הגלגל!».",
        "התוצאה נקבעת בשרת ברגע הלחיצה, והגלגל מסתובב ועוצר בדיוק על המקטע שהוגרל.",
        "המקטע שמתחת לחץ העליון קובע את המכפיל — ×10 הוא הנדיר והגדול ביותר.",
      ]}
      paytable={[
        { label: "×10 · מקטע 1 מתוך 10", value: "×10" },
        { label: "×5 · מקטע 1 מתוך 10", value: "×5" },
        { label: "×3 · מקטע 1 מתוך 10", value: "×3" },
        { label: "×2 · 3 מקטעים מתוך 10", value: "×2" },
        { label: "0 · 4 מקטעים מתוך 10", value: "×0" },
      ]}
      note="כל התשלומים כוללים את ההימור המקורי. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
