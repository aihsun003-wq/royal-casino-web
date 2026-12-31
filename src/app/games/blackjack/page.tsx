"use client";
import { useState } from "react";
import { GameHead, LoginNote, BetPanel, ResultBanner, useMe, playGame, actGame } from "@/components/gamekit";
import { GameGuide } from "@/components/gameGuide";
import "./extra.css";


const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];
function handValue(cards: any[]): number {
  let total = 0, aces = 0;
  for (const c of cards) { if (c.hidden) continue; if (c.rank === 1) { aces++; total += 11; } else total += Math.min(c.rank, 10); }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}
function CardView({ c }: { c: any }) {
  if (c.hidden) return <div className="playing-card back" aria-label="קלף נסתר" />;
  const red = c.suit === 1 || c.suit === 2;
  return (
    <div className={`playing-card ${red ? "red-suit" : ""}`}>
      <span>{RANKS[c.rank]}{SUITS[c.suit]}</span>
      <span className="suit">{SUITS[c.suit]}</span>
      <span style={{ transform: "rotate(180deg)" }}>{RANKS[c.rank]}{SUITS[c.suit]}</span>
    </div>
  );
}
const OUTCOME_HE: Record<string, string> = {
  blackjack: "👑 בלאק ג׳ק!", bust: "💥 עברת 21", win: "🎉 ניצחת את הדילר!",
  push: "🤝 תיקו — ההימור הוחזר", lose: "הדילר ניצח",
};

export default function Blackjack() {
  const { me, loaded, refresh } = useMe();
  const [bet, setBet] = useState(100);
  const [round, setRound] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const active = round?.status === "ACTIVE";
  const done = round?.status === "COMPLETED";

  async function deal() {
    setBusy(true); setMsg("");
    try { const d = await playGame("blackjack", bet); setRound(d.round); refresh(); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  async function act(action: string) {
    setBusy(true); setMsg("");
    try { const d = await actGame(round, action); setRound(d.round); refresh(); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  return (<div className="bj25">
    <GameHead title="בלאק ג׳ק" icon="🃏" />
    {loaded && !me && <LoginNote />}
    <div className="stage felt">
      {round?.state?.player ? (<>
        <p className="hand-label">הדילר
          <span className="val num">{active ? handValue(round.state.dealer) + " + ?" : handValue(round.state.dealer)}</span></p>
        <div className="hand">{round.state.dealer.map((c: any, i: number) => <CardView key={i} c={c} />)}</div>
        <p className="hand-label">היד שלך
          <span className="val num">{handValue(round.state.player)}</span></p>
        <div className="hand">{round.state.player.map((c: any, i: number) => <CardView key={i} c={c} />)}</div>
        {done && <ResultBanner bet={round.bet} payout={round.payout}
          text={OUTCOME_HE[round.result?.outcome] || "הסיבוב הסתיים"} />}
        {active && (
          <div className="action-row">
            <button disabled={busy} onClick={() => act("hit")}>🃏 קח קלף</button>
            <button className="ghost" disabled={busy} onClick={() => act("stand")}>✋ עמוד</button>
          </div>
        )}
      </>) : (
        <div style={{ padding: "26px 0" }}>
          <div style={{ fontSize: 72 }}>🃏</div>
          <p style={{ color: "#eafff2", fontSize: 18 }}>התקרב ל־21 בלי לעבור. הדילר עומד על 17.</p>
        </div>
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
    </div>
    {!active && (
      <BetPanel bet={bet} setBet={setBet} balance={me?.balance}>
        <button className="big" disabled={!me || busy || bet < 1} onClick={deal}>
          {done ? "🔄 סיבוב חדש — חלק קלפים" : "🃏 חלק קלפים"}
        </button>
        <p className="muted" style={{ marginTop: 10 }}>בלאק ג׳ק ביד הראשונה משלם ×2.5 · ניצחון ×2 · תיקו מחזיר את ההימור.</p>
      </BetPanel>
    )}
    <GameGuide title="בלאק ג׳ק"
      steps={[
        "בחר הימור ולחץ «חלק קלפים» — תקבל שני קלפים גלויים, לדילר אחד גלוי ואחד נסתר.",
        "«קח קלף» מוסיף קלף ליד שלך; «עמוד» מסיים את התור והדילר חושף ומשחק.",
        "המטרה: להתקרב ל־21 בלי לעבור. אס שווה 11 או 1 — מה שטוב לך יותר. J/Q/K שווים 10.",
        "הדילר חייב לקחת קלפים עד 17 ועומד על 17 ומעלה. אם הדילר עובר 21 — ניצחת.",
        "בלאק ג׳ק (21 בשני הקלפים הראשונים) משלם מיד. אין הכפלה, פיצול או ביטוח במשחק זה.",
      ]}
      paytable={[
        { label: "👑 בלאק ג׳ק ביד הראשונה", value: "×2.5" },
        { label: "🎉 ניצחון על הדילר", value: "×2" },
        { label: "🤝 תיקו", value: "×1 — ההימור חוזר" },
        { label: "💥 עברת 21 / הדילר ניצח", value: "×0" },
      ]}
      note="כל התשלומים כוללים את ההימור המקורי. מטבעות וירטואליים בלבד — בלי פרסים ובלי ערך כספי." />
  </div>);
}
