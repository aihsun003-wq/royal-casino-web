"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, fmt } from "@/components/gamekit";
import { api, idem } from "@/components/api";
import { setGlobalBalance } from "@/components/shell";
import { sfx } from "@/components/sound";
import { GameGuide } from "@/components/gameGuide";
import { crashMultiplierAtMs, floor2 } from "@/lib/crashMath";
import "./extra.css";

type Phase = "idle" | "flying" | "cashed" | "crashed";

/**
 * Live Crash: the crash point is drawn and stored on the server at launch
 * (never sent to the client while flying). The multiplier shown here is
 * derived from the server start timestamp; cash-out is computed and capped
 * server-side, so this display can never change the payout.
 */
export default function Crash() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [autoTarget, setAutoTarget] = useState(0); // 0 = off
  const [phase, setPhase] = useState<Phase>("idle");
  const [mult, setMult] = useState(1);
  const [round, setRound] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const raf = useRef<number>(0);
  const poll = useRef<any>(null);
  const offset = useRef(0); // serverNow - clientNow (ms)
  const autoFired = useRef(false);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const autoTargetRef = useRef(0);
  autoTargetRef.current = autoTarget;

  const stopLoops = () => { cancelAnimationFrame(raf.current); clearInterval(poll.current); };
  useEffect(() => () => stopLoops(), []);

  const finish = useCallback((r: any) => {
    stopLoops();
    setRound(r);
    const crashed = r.result?.outcome === "crashed";
    setMult(crashed ? r.result.crashPoint : r.result?.cashedOutAt ?? 1);
    setPhase(crashed ? "crashed" : "cashed");
    phaseRef.current = crashed ? "crashed" : "cashed";
    refresh();
    api("/api/games/crash").then(d => setHistory(d.history || [])).catch(() => {});
  }, [refresh]);

  const cashout = useCallback(async (roundId: string) => {
    if (phaseRef.current !== "flying") return;
    setBusy(true); setMsg("");
    try {
      const d = await api("/api/games/crash", { action: "cashout", roundId });
      if (d.balance !== undefined) setGlobalBalance(d.balance);
      finish(d.round);
    } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }, [finish]);
  const cashoutRef = useRef(cashout);
  cashoutRef.current = cashout;

  const startLoops = useCallback((r: any) => {
    stopLoops();
    autoFired.current = false;
    const tick = () => {
      if (phaseRef.current !== "flying") return;
      const elapsed = Date.now() + offset.current - r.startedAtMs;
      const m = crashMultiplierAtMs(Math.max(0, elapsed));
      setMult(m);
      if (autoTargetRef.current > 1 && m >= autoTargetRef.current && !autoFired.current) {
        autoFired.current = true;
        cashoutRef.current(r.id);
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    poll.current = setInterval(async () => {
      try {
        const d = await api(`/api/games/crash?roundId=${encodeURIComponent(r.id)}`);
        if (d.round.serverNowMs) offset.current = d.round.serverNowMs - Date.now();
        if (d.round.status === "COMPLETED") finish(d.round);
      } catch { /* keep flying; server still authoritative on cash-out */ }
    }, 600);
  }, [finish]);

  // Load history + resume a flying round after refresh.
  useEffect(() => {
    if (!me) return;
    api("/api/games/crash").then(d => {
      setHistory(d.history || []);
      if (d.serverNowMs) offset.current = d.serverNowMs - Date.now();
      if (d.active?.status === "ACTIVE" && phaseRef.current === "idle") {
        setRound(d.active); setBet(d.active.bet);
        setPhase("flying"); phaseRef.current = "flying";
        startLoops(d.active);
      } else if (d.active?.status === "COMPLETED" && phaseRef.current === "idle") {
        finish(d.active);
      }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);

  async function launch() {
    if (phase === "flying" || busy) return;
    setBusy(true); setMsg(""); setRound(null); setMult(1);
    try {
      sfx("spin");
      const d = await api("/api/games/crash", { action: "start", bet, idempotencyKey: idem() });
      if (d.balance !== undefined) setGlobalBalance(d.balance);
      if (d.round.serverNowMs) offset.current = d.round.serverNowMs - Date.now();
      setRound(d.round);
      if (d.round.status === "COMPLETED") { finish(d.round); }
      else {
        setPhase("flying"); phaseRef.current = "flying";
        startLoops(d.round);
      }
      refresh();
    } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  const flying = phase === "flying";
  const potential = Math.floor((round?.bet ?? bet) * floor2(mult));
  // Graph geometry: log scale, rescales as the multiplier climbs.
  const scale = Math.max(10, mult * 1.2);
  const progress = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(scale));
  const x = 16 + progress * 322, y = 252 - Math.pow(progress, 1.35) * 208;
  const curve = Array.from({ length: 25 }, (_, i) => {
    const p = progress * (i / 24);
    return `${i === 0 ? "M" : "L"} ${(16 + p * 322).toFixed(1)} ${(252 - Math.pow(p, 1.35) * 208).toFixed(1)}`;
  }).join(" ");

  return (
    <div className="crash25">
      <GameHead title="קרראש חי" icon="🚀" />
      {loaded && !me && <LoginNote />}
      <div className="stage">
        <div className={`crash-screen ${phase === "crashed" ? "crash-shake" : ""}`}>
          <svg viewBox="0 0 360 300" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="crashTrail" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#2f6fd0" />
                <stop offset="60%" stopColor="#f5d76e" />
                <stop offset="100%" stopColor="#ff9d3c" />
              </linearGradient>
              <linearGradient id="crashFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(245,215,110,.34)" />
                <stop offset="100%" stopColor="rgba(245,215,110,0)" />
              </linearGradient>
            </defs>
            {[60, 120, 180, 240].map(gy =>
              <line key={gy} x1="0" y1={gy} x2="360" y2={gy} stroke="rgba(120,170,240,.22)" strokeDasharray="4 7" />)}
            {mult > 1.01 && <>
              <path d={`${curve} L ${x} 252 L 16 252 Z`} fill="url(#crashFill)" />
              <path d={curve} fill="none"
                stroke={phase === "crashed" ? "#ff5c73" : phase === "cashed" ? "#4be38a" : "url(#crashTrail)"}
                strokeWidth="5" strokeLinecap="round" />
            </>}
            <text className="crash-rocket" x={Math.min(330, x)} y={Math.max(34, y - 10)}
              fontSize="38" textAnchor="middle">
              {phase === "crashed" ? "💥" : "🚀"}
            </text>
          </svg>
          <div className={`crash-mult ${phase === "crashed" ? "crashed" : phase === "cashed" ? "won" : ""}`}>
            <span className="num">×{mult.toFixed(2)}</span>
            <small>
              {flying ? `משיכה עכשיו: ${fmt(potential)} מטבעות`
                : phase === "cashed" ? `משכת ב־×${round?.result?.cashedOutAt?.toFixed(2)} · ההתרסקות הייתה ב־×${round?.result?.crashPoint?.toFixed(2)}`
                : phase === "crashed" ? `התרסק ב־×${round?.result?.crashPoint?.toFixed(2)}`
                : "המכפיל עולה בזמן אמת — משוך לפני ההתרסקות!"}
            </small>
          </div>
        </div>

        {history.length > 0 && (
          <div className="crash-history" aria-label="התרסקויות אחרונות">
            {history.map((h, i) => (
              <span key={i} className={`num ${h.crashPoint < 2 ? "low" : h.crashPoint < 10 ? "mid" : "high"}`}>
                ×{Number(h.crashPoint).toFixed(2)}
              </span>
            ))}
          </div>
        )}

        {flying ? (
          <button className="cashout-btn" disabled={busy} onClick={() => cashout(round.id)}>
            💰 משוך עכשיו · <span className="num">{fmt(potential)}</span> מטבעות (×{floor2(mult).toFixed(2)})
          </button>
        ) : round && (
          <ResultBanner bet={round.bet} payout={round.payout}
            text={phase === "cashed" ? "🚀 משכת בזמן!" : "💥 התרסקות!"} />
        )}
        {msg && <p className="error" role="alert">{msg}</p>}
      </div>

      <fieldset disabled={flying}>
        <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
          <label style={{ fontWeight: 800, color: "var(--gold3)" }}>
            משיכה אוטומטית ביעד (0 = כבוי)
            <input type="number" inputMode="decimal" step="0.1" min="0" max="1000"
              value={autoTarget || ""} placeholder="לדוגמה 2.00"
              onChange={e => setAutoTarget(Math.max(0, +e.target.value || 0))} />
          </label>
          <div className="quick-row">
            {[0, 1.5, 2, 3, 5, 10].map(t => (
              <button key={t} type="button" className={autoTarget === t ? "" : "ghost"}
                onClick={() => setAutoTarget(t)}>
                {t === 0 ? "ידני" : `×${t}`}
              </button>
            ))}
          </div>
          <p className="muted">
            נקודת ההתרסקות נקבעת בשרת ברגע השיגור ואינה ידועה מראש.
            המכפיל מחושב בשרת לפי זמן הטיסה — משיכה כפולה משלמת פעם אחת בלבד.
          </p>
          <button className="big" disabled={!me || flying || busy || bet < 1} onClick={launch}>
            {flying ? "🚀 טס…" : "🚀 שגר!"}
          </button>
        </BetPanel>
      </fieldset>

      <GameGuide
        title="קרראש חי"
        steps={[
          "בחר סכום הימור ולחץ «שגר!» — ההימור יורד מיד מהיתרה.",
          "הרקטה ממריאה והמכפיל עולה בזמן אמת: ×1.00, ×1.50, ×2.00…",
          "לחץ «משוך עכשיו» בכל רגע כדי לקבל את ההימור כפול המכפיל הנוכחי.",
          "אם הרקטה מתרסקת לפני שמשכת — ההימור אבוד. אפשר גם להגדיר משיכה אוטומטית ביעד.",
          "סגרת את הדף באמצע טיסה? הסיבוב ממשיך בשרת וייטען מחדש כשתחזור.",
        ]}
        paytable={[
          { label: "משיכה ב־×1.50", value: "×1.50 מההימור" },
          { label: "משיכה ב־×2.00", value: "×2 מההימור" },
          { label: "משיכה ב־×10.00", value: "×10 מההימור" },
          { label: "התרסקות לפני משיכה", value: "×0 — ההימור אבוד" },
        ]}
        note="המכפיל המשולם מחושב בשרת לפי זמן הטיסה ומוגבל לנקודת ההתרסקות. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי."
      />
    </div>
  );
}
