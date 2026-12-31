"use client";
import { Fragment, useMemo, useRef, useState } from "react";
import { GameHead, LoginNote, ChipRow, ResultBanner, useMe, playGame, fmt, sleep } from "@/components/gamekit";

// European single-zero pocket order, clockwise from 0 (mirrors server ROULETTE_ORDER).
const ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const colorOf = (n: number) => n === 0 ? "green" : RED.has(n) ? "red" : "black";
const FILL: Record<string, string> = { red: "#b3122e", black: "#1b1b1b", green: "#0e7a4a" };
const STEP = 360 / 37;

function wedge(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

function Wheel({ rotation }: { rotation: number }) {
  const C = 200, R = 192;
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="גלגל רולטה אירופית">
      <defs>
        <radialGradient id="hub" cx="38%" cy="32%">
          <stop offset="0%" stopColor="#fff3c4" /><stop offset="55%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#8a6d1f" />
        </radialGradient>
        <radialGradient id="rim" cx="50%" cy="42%">
          <stop offset="78%" stopColor="#2a1e0c" /><stop offset="92%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#6e5518" />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={199} fill="url(#rim)" />
      <g className="wheel-rotor" style={{ transform: `rotate(${rotation}deg)` }}>
        {ORDER.map((n, i) => (
          <g key={n}>
            <path d={wedge(C, C, R - 8, i * STEP - STEP / 2, i * STEP + STEP / 2)}
              fill={FILL[colorOf(n)]} stroke="#d4af37" strokeWidth="1" />
            <text x={C} y={C - R + 34} fill="#fff" fontSize="15" fontWeight="800" textAnchor="middle"
              transform={`rotate(${i * STEP} ${C} ${C})`}>{n}</text>
          </g>
        ))}
        <circle cx={C} cy={C} r="118" fill="#171208" stroke="#d4af37" strokeWidth="2" />
        <circle cx={C} cy={C} r="86" fill="none" stroke="#3d3016" strokeWidth="10" />
        {[0, 90, 180, 270].map(a => (
          <line key={a} x1={C} y1={C} x2={C + 112 * Math.sin(a * Math.PI / 180)}
            y2={C - 112 * Math.cos(a * Math.PI / 180)} stroke="#d4af37" strokeWidth="5" strokeLinecap="round" />
        ))}
        <circle cx={C} cy={C} r="34" fill="url(#hub)" stroke="#6e5518" strokeWidth="2" />
        <text x={C} y={C + 8} textAnchor="middle" fontSize="24">👑</text>
      </g>
      {/* ball resting at the pointer */}
      <circle cx={C} cy={26} r="11" fill="#fdfdf8" stroke="#b9b2a0" strokeWidth="1.5" />
      <circle cx={C - 3.5} cy={22.5} r="3.5" fill="#fff" />
    </svg>
  );
}

type Bet = { kind: string; value?: number; numbers?: number[]; amount: number };
const keyOf = (b: { kind: string; value?: number; numbers?: number[] }) =>
  `${b.kind}:${b.value ?? ""}:${b.numbers?.join("-") ?? ""}`;
const PROFIT: Record<string, number> = { straight: 35, split: 17, street: 11, corner: 8, sixline: 5, dozen: 2, column: 2, red: 1, black: 1, even: 1, odd: 1, low: 1, high: 1 };
const KIND_HE: Record<string, string> = { straight: "מספר מדויק", split: "פיצול", street: "שלשה", corner: "פינה", sixline: "שורת שישה", dozen: "תריסר", column: "טור", red: "אדום", black: "שחור", even: "זוגי", odd: "אי־זוגי", low: "1–18", high: "19–36" };
function betLabel(b: Bet): string {
  if (b.numbers) return `${KIND_HE[b.kind]} ${b.numbers.join("·")}`;
  if (b.kind === "straight") return `מספר ${b.value}`;
  if (b.kind === "dozen") return `תריסר ${(b.value! - 1) * 12 + 1}–${b.value! * 12}`;
  if (b.kind === "column") return `טור ${b.value}`;
  return KIND_HE[b.kind] || b.kind;
}

export default function Roulette() {
  const { me, loaded, refresh } = useMe();
  const [chip, setChip] = useState(50);
  const [bets, setBets] = useState<Bet[]>([]);
  const [history, setHistory] = useState<Bet[][]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [recent, setRecent] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const rotRef = useRef(0);
  const total = useMemo(() => bets.reduce((s, b) => s + b.amount, 0), [bets]);
  const amountOn = (kind: string, value?: number, numbers?: number[]) =>
    bets.find(b => keyOf(b) === keyOf({ kind, value, numbers }))?.amount || 0;

  function place(kind: string, value?: number, numbers?: number[]) {
    if (spinning) return;
    setHistory(h => [...h.slice(-30), bets]);
    setBets(prev => {
      const k = keyOf({ kind, value, numbers });
      const ex = prev.find(b => keyOf(b) === k);
      return ex
        ? prev.map(b => keyOf(b) === k ? { ...b, amount: b.amount + chip } : b)
        : [...prev, { kind, value, numbers, amount: chip }];
    });
    setResult(null); setMsg("");
  }
  // Border-zone geometry: board columns are .72fr (zero) + 12×1fr + .95fr (2:1).
  const TOTAL_FR = 0.72 + 12 + 0.95;
  const xFr = (fr: number) => `${(fr / TOTAL_FR) * 100}%`;
  const colCenter = (c: number) => xFr(0.72 + (c - 1) + 0.5); // c=1..12
  const colEdge = (c: number) => xFr(0.72 + c); // right edge of column c (c=0 → zero|numbers)
  const rowCenter = (r: number) => `${((2 - r) + 0.5) / 3 * 100}%`; // r: 0=bottom(1,4..) 2=top(3,6..)
  const rowEdge = (r: number) => `${(2 - r) / 3 * 100}%`; // top edge of row r
  const zone = (kind: string, numbers: number[], left: string, top: string, w: number, h: number, z = 4) => {
    const amt = amountOn(kind, undefined, numbers);
    return (
      <button key={`${kind}-${numbers.join("-")}`} type="button" disabled={spinning}
        className={`zone ${amt ? "has-bet" : ""}`}
        style={{ left, top, width: w, height: h, zIndex: z }}
        onClick={() => place(kind, undefined, numbers)}
        aria-label={`הימור ${KIND_HE[kind]} ${numbers.join(", ")} תשלום ${PROFIT[kind]} ל-1`}>
        {amt > 0 && <span className="stack num">{fmt(amt)}</span>}
      </button>
    );
  };
  const zones: React.ReactNode[] = [];
  // splits: vertical (between columns) + horizontal (between rows) + zero splits
  for (let c = 1; c <= 11; c++) for (let r = 0; r <= 2; r++) {
    const n = (c - 1) * 3 + r + 1;
    zones.push(zone("split", [n, n + 3], colEdge(c), rowCenter(r), 18, 36));
  }
  for (let c = 1; c <= 12; c++) for (let r = 0; r <= 1; r++) {
    const n = (c - 1) * 3 + r + 1;
    zones.push(zone("split", [n, n + 1], colCenter(c), rowEdge(r), 36, 18));
  }
  [1, 2, 3].forEach(n => zones.push(zone("split", [0, n], colEdge(0), rowCenter(n - 1), 18, 36)));
  // corners at intersections + zero corner
  for (let c = 1; c <= 11; c++) for (let r = 0; r <= 1; r++) {
    const n = (c - 1) * 3 + r + 1;
    zones.push(zone("corner", [n, n + 1, n + 3, n + 4], colEdge(c), rowEdge(r), 22, 22, 6));
  }
  zones.push(zone("corner", [0, 1, 2, 3], colEdge(0), "50%", 22, 22, 6));
  // zero streets at zero|numbers edge between rows
  zones.push(zone("street", [0, 1, 2], colEdge(0), rowEdge(0), 22, 22, 6));
  zones.push(zone("street", [0, 2, 3], colEdge(0), rowEdge(1), 22, 22, 6));
  // streets + six-lines along bottom edge
  for (let c = 1; c <= 12; c++) {
    const n = (c - 1) * 3 + 1;
    zones.push(zone("street", [n, n + 1, n + 2], colCenter(c), "100%", 34, 20, 5));
    if (c <= 11) zones.push(zone("sixline", [n, n + 1, n + 2, n + 3, n + 4, n + 5], colEdge(c), "100%", 24, 20, 6));
  }
  const undo = () => { if (history.length) { setBets(history[history.length - 1]); setHistory(history.slice(0, -1)); } };
  const clear = () => { if (bets.length) { setHistory(h => [...h, bets]); setBets([]); } };
  const double = () => { if (bets.length) { setHistory(h => [...h, bets]); setBets(bets.map(b => ({ ...b, amount: b.amount * 2 }))); } };

  async function spin() {
    if (!bets.length || spinning) return;
    setSpinning(true); setMsg(""); setResult(null);
    try {
      const d = await playGame("roulette", total, { bets });
      const n = d.round.result.number as number;
      const idx = ORDER.indexOf(n);
      // Land the winning pocket exactly under the top pointer, after full turns.
      const target = Math.ceil(rotRef.current / 360) * 360 + 360 * 5 + (360 - idx * STEP) % 360;
      rotRef.current = target; setRotation(target);
      await sleep(5400);
      setResult(d.round); setRecent(r => [n, ...r].slice(0, 14));
      refresh();
    } catch (e: any) { setMsg(e.message); }
    setSpinning(false);
  }

  const cell = (kind: string, value: number | undefined, label: React.ReactNode, cls: string, extra = "") => {
    const amt = amountOn(kind, value);
    return (
      <button key={`${kind}-${value ?? label}`} type="button" disabled={spinning}
        className={`${cls} ${extra} ${amt ? "has-bet" : ""}`} onClick={() => place(kind, value)}
        aria-label={`הימור ${label}`}>
        {label}{amt > 0 && <span className="stack num">{fmt(amt)}</span>}
      </button>
    );
  };
  // Board columns left→right: 3,6,…,36 (top), 2,5,…,35, 1,4,…,34 (bottom)
  const rows = [3, 2, 1].map(r => Array.from({ length: 12 }, (_, i) => i * 3 + r));
  const colOfRow = [3, 2, 1]; // bottom row (1,4,…) is column 1

  return (<>
    <GameHead title="רולטה אירופית" icon="🎡" />
    {loaded && !me && <LoginNote />}
    <div className="stage">
      <div className="wheel-wrap"><div className="wheel-pointer" /><Wheel rotation={rotation} /></div>
      <div className="history-dots" aria-label="מספרים אחרונים">
        {recent.length === 0 && <span className="muted" style={{ width: "auto", background: "none", border: 0 }}>המספרים האחרונים יופיעו כאן</span>}
        {recent.map((n, i) => <span key={i} className={`h-${colorOf(n)} num`}>{n}</span>)}
      </div>
      {result && (
        <ResultBanner bet={result.bet} payout={result.payout}
          text={<>הכדור עצר על <span className="num">{result.result.number}</span>{" "}
            {result.result.color === "red" ? "🔴 אדום" : result.result.color === "black" ? "⚫ שחור" : "🟢 אפס"}</>} />
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
    </div>

    <div className="panel">
      <b style={{ color: "var(--gold3)" }}>בחר צ׳יפ, ואז לחץ על הלוח להנחת הימורים</b>
      <ChipRow value={chip} onPick={setChip} />
      <div className="board-wrap">
      <div className="board" role="group" aria-label="לוח הימורי רולטה">
        {cell("straight", 0, "0", "b-green", "zero")}
        {rows.map((row, ri) => (
          <Fragment key={ri}>
            {row.map(n => cell("straight", n, n, colorOf(n) === "red" ? "b-red" : "b-black"))}
            {cell("column", colOfRow[ri], "2:1", "b-out")}
          </Fragment>
        ))}
      </div>
      <div className="board-zones">{zones}</div>
      </div>
      <div className="board-rows dozens">
        <span className="spacer" />
        {[1, 2, 3].map(d => cell("dozen", d, `${(d - 1) * 12 + 1}–${d * 12}`, "b-out"))}
        <span className="spacer" />
      </div>
      <div className="board-rows even">
        <span className="spacer" />
        {cell("low", undefined, "1–18", "b-out")}
        {cell("even", undefined, "זוגי", "b-out")}
        {cell("red", undefined, "🔴", "b-red")}
        {cell("black", undefined, "⚫", "b-black")}
        {cell("odd", undefined, "אי־זוגי", "b-out")}
        {cell("high", undefined, "19–36", "b-out")}
        <span className="spacer" />
      </div>
      <div className="roulette-tools">
        <button type="button" className="ghost" disabled={!history.length || spinning} onClick={undo}>↩ ביטול אחרון</button>
        <button type="button" className="ghost" disabled={!bets.length || spinning} onClick={double}>×2 הכפל</button>
        <button type="button" className="ghost" disabled={!bets.length || spinning} onClick={clear}>🗑 נקה לוח</button>
      </div>
      {bets.length > 0 && (
        <div className="bet-summary" aria-label="סיכום הימורים">
          {bets.map(b => (
            <div className="bet-line" key={keyOf(b)}>
              <span>{betLabel(b)} <small className="muted">({PROFIT[b.kind]}:1)</small></span>
              <span className="num">{fmt(b.amount)} ← {fmt(b.amount * (PROFIT[b.kind] + 1))}</span>
            </div>
          ))}
        </div>
      )}
      <p className="total-bet">סך ההימורים: <span className="num">{fmt(total)}</span> מטבעות
        {me && <> · יתרה: <span className="num">{fmt(me.balance)}</span></>}</p>
      <button className="big" disabled={!me || !bets.length || spinning || (me && total > me.balance)} onClick={spin}>
        {spinning ? "🎡 הגלגל מסתובב…" : me && total > me.balance ? "אין מספיק מטבעות" : "🎡 סובב!"}
      </button>
      <p className="muted" style={{ marginTop: 12 }}>
        תשלומים (רווח:הימור): מספר מדויק 35:1 · פיצול 17:1 · שלשה 11:1 · פינה 8:1 · שורת שישה 5:1 ·
        תריסר/טור 2:1 · אדום/שחור, זוגי/אי־זוגי, 1–18/19–36 — 1:1. בנוסף מוחזר סכום ההימור.
        לחץ על הגבול בין מספרים לפיצול, על הפינה בין ארבעה מספרים לפינה, ועל הקצה התחתון של טור לשלשה/שורת שישה.
      </p>
    </div>
  </>);
}
