"use client";
import { useEffect, useRef, useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


const MULTS = [10, 3, 1.5, 0.5, 0.3, 0.5, 1.5, 3, 10];
const ROWS = 8, W = 360, TOP = 34, DY = 34, DX = 36;
// Ball x after k rows with s right-moves; peg grid centered.
const ballX = (row: number, rights: number) => W / 2 + (rights - row / 2) * DX;
const ballY = (row: number) => TOP + row * DY;

export default function Plinko() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [hitSlot, setHitSlot] = useState<number | null>(null);
  const [round, setRound] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const raf = useRef<number>(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  async function drop() {
    if (busy) return;
    setBusy(true); setMsg(""); setRound(null); setHitSlot(null);
    let d: any;
    try { d = await playGame("plinko", bet); }
    catch (e: any) { setMsg(e.message); setBusy(false); return; }
    const dirs: number[] = d.round.result.directions;
    // Waypoints: start above first peg, then after each row, then into the slot.
    const pts = [{ x: W / 2, y: 14 }];
    let rights = 0;
    dirs.forEach((dir, i) => { rights += dir; pts.push({ x: ballX(i + 1, rights), y: ballY(i + 1) }); });
    pts.push({ x: ballX(ROWS, rights), y: ballY(ROWS) + 30 });
    const segMs = 300, t0 = performance.now();
    const tick = (t: number) => {
      const elapsed = t - t0;
      const seg = Math.min(pts.length - 2, Math.floor(elapsed / segMs));
      const p = Math.min(1, (elapsed - seg * segMs) / segMs);
      const a = pts[seg], b = pts[seg + 1];
      setPos({
        x: a.x + (b.x - a.x) * p,
        y: a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * 7, // little bounce arc
      });
      if (elapsed < segMs * (pts.length - 1)) { raf.current = requestAnimationFrame(tick); return; }
      setPos(pts[pts.length - 1]);
      setHitSlot(d.round.result.slot); setRound(d.round); setBusy(false); refresh();
    };
    raf.current = requestAnimationFrame(tick);
  }

  return (<div className="plinko25">
    <GameHead title="פלינקו" icon="🔴" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      <div className="plinko-wrap">
        <svg viewBox={`0 0 ${W} ${ballY(ROWS) + 44}`} role="img" aria-label="לוח פלינקו">
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: r + 1 }, (_, i) => (
              <circle key={`${r}-${i}`} cx={ballX(r, i)} cy={ballY(r)} r="5"
                fill="#d4af37" stroke="#6e5518" strokeWidth="1" />
            )))}
          {pos && <>
            <circle cx={pos.x} cy={pos.y} r="11" fill="#e0234a" stroke="#fff" strokeWidth="2" />
            <circle cx={pos.x - 3.5} cy={pos.y - 3.5} r="3.5" fill="#ffb3c2" />
          </>}
          {!pos && <circle cx={W / 2} cy={14} r="11" fill="#e0234a" stroke="#fff" strokeWidth="2" />}
        </svg>
        <div className="plinko-slots">
          {MULTS.map((m, i) => (
            <span key={i} className={`${i === 0 || i === 8 ? "edge" : i >= 3 && i <= 5 ? "mid" : ""} ${hitSlot === i ? "hit" : ""}`}>
              ×{m}
            </span>
          ))}
        </div>
      </div>
      {round && !busy && (
        <ResultBanner bet={round.bet} payout={round.payout}
          text={`הכדור נחת על ×${round.result.multiplier}`} />
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
      <p className="muted">הכדור פוגע ב־8 שורות פינים; המסלול נקבע בשרת. הקצוות משלמים ×10, המרכז פחות מההימור.</p>
    </div>
    <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
      <button className="big" disabled={!me || busy || bet < 1} onClick={drop}>
        {busy ? "🔴 הכדור נופל…" : "🔴 הפל כדור!"}
      </button>
    </BetPanel>
    <GameGuide title="פלינקו"
      steps={[
        "בחר סכום הימור ולחץ «הפל כדור!».",
        "הכדור נופל דרך 8 שורות פינים; בכל פין הוא קופץ שמאלה או ימינה — המסלול נקבע בשרת.",
        "התא שבו הכדור נוחת קובע את המכפיל: הקצוות נדירים ומשלמים ×10, המרכז נפוץ ומחזיר פחות מההימור.",
      ]}
      paytable={MULTS.map((m, i) => ({
        label: `תא ${i + 1}${i === 0 || i === 8 ? " (קצה)" : i === 4 ? " (מרכז)" : ""}`,
        value: `×${m}`,
      }))}
      note="מכפיל מתחת ל־×1 מחזיר חלק מההימור בלבד. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
