"use client";
import { useEffect, useState } from "react";
import { GameHead, LoginNote, useMe, fmt } from "@/components/gamekit";
import { api, idem } from "@/components/api";
import { sfx } from "@/components/sound";
import { setGlobalBalance } from "@/components/shell";
import "./extra.css";

const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];
const STREET_HE: Record<string, string> = { preflop: "פרה־פלופ", flop: "פלופ", turn: "טרן", river: "ריבר" };
const BUYINS = [500, 1000, 2500, 5000, 10000];
const RANKINGS: [string, string][] = [
  ["רויאל פלאש", "A K Q J 10 מאותה סדרה — היד החזקה ביותר"],
  ["סטרייט פלאש", "חמישה קלפים ברצף מאותה סדרה"],
  ["רביעייה", "ארבעה קלפים מאותו ערך"],
  ["פול האוס", "שלישייה + זוג"],
  ["פלאש", "חמישה קלפים מאותה סדרה"],
  ["סטרייט", "חמישה קלפים ברצף (A-2-3-4-5 הוא הנמוך ביותר)"],
  ["שלישייה", "שלושה קלפים מאותו ערך"],
  ["שני זוגות", "שני זוגות שונים"],
  ["זוג", "שני קלפים מאותו ערך"],
  ["קלף גבוה", "אף אחת מהידיים למעלה — הקלף הגבוה מנצח"],
];

function CardView({ c, big }: { c: any; big?: boolean }) {
  if (!c) return <div className={`pk-card slot ${big ? "big" : ""}`} aria-hidden>·</div>;
  if (c.hidden) return <div className={`pk-card back ${big ? "big" : ""}`} aria-label="קלף נסתר של בוט" />;
  const red = c.suit === 1 || c.suit === 2;
  return (
    <div className={`pk-card ${big ? "big" : ""} ${red ? "red" : ""}`}>
      <span>{RANKS[c.rank]}</span><span>{SUITS[c.suit]}</span>
    </div>
  );
}

function SeatView({ seat, big }: { seat: any; big?: boolean }) {
  return (
    <div className={`pk-seat ${seat.isTurn ? "turn" : ""} ${seat.folded ? "folded" : ""}`}>
      <div className="pk-avatar" aria-hidden>{seat.isBot ? "🤖" : "👑"}</div>
      <div className="pk-name">
        {seat.name}
        {seat.isBot && <span className="pk-bot-tag">בוט</span>}
        {seat.isButton && <span className="pk-dealer" title="דילר">D</span>}
      </div>
      <div className="pk-stack num">🪙 {fmt(seat.stack)}{seat.allIn && seat.stack === 0 ? " · אול-אין" : ""}</div>
      <div className="pk-cards">
        {seat.hole.length
          ? seat.hole.map((c: any, i: number) => <CardView key={i} c={c} big={big} />)
          : <span className="pk-last">ממתין ליד הבאה</span>}
      </div>
      {seat.bet > 0 && <div><span className="pk-bet num">הימור {fmt(seat.bet)}</span></div>}
      <div className="pk-last">{seat.folded ? "התקפל" : seat.lastAction}{seat.handName ? ` · ${seat.handName}` : ""}</div>
    </div>
  );
}

export default function Poker() {
  const { me, loaded, refresh } = useMe();
  const [round, setRound] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [buyIn, setBuyIn] = useState(1000);
  const [variant, setVariant] = useState<"holdem" | "omaha">("holdem");
  const [raiseTo, setRaiseTo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const table = round?.table;
  const hand = table?.hand;
  const handActive = !!hand && !hand.complete;
  const legal = table?.legal;
  const myTurn = handActive && hand.toAct === 0;

  useEffect(() => {
    api("/api/games/poker").then(d => {
      setConfig(d.config);
      if (d.round) { setRound(d.round); setVariant(d.round.table.variant); }
    }).catch(() => {});
  }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (legal) setRaiseTo(legal.minRaiseTo);
  }, [legal?.minRaiseTo, hand?.street, table?.handNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  async function call(body: any) {
    setBusy(true); setMsg("");
    try {
      const d = await api("/api/games/poker", body);
      setRound(d.round);
      if (d.balance !== undefined) setGlobalBalance(d.balance);
      refresh();
      return d;
    } catch (e: any) { setMsg(e.message); }
    finally { setBusy(false); }
  }
  const start = () => { sfx("chip"); call({ action: "start", buyIn, variant, idempotencyKey: idem() }); };
  const deal = () => { sfx("click"); call({ action: "deal", roundId: round.id, variant, actionId: idem() }); };
  const move = (m: string, amount?: number) => {
    sfx(m === "fold" ? "lose" : "chip");
    call({ action: "act", roundId: round.id, move: m, amount, actionId: idem() });
  };
  const rebuy = () => call({ action: "rebuy", roundId: round.id, amount: table.buyIn, actionId: idem() });
  const cashout = () => { sfx("win"); call({ action: "cashout", roundId: round.id, actionId: idem() }); };

  const winnersText = hand?.complete && hand.winners?.length
    ? hand.winners.map((w: any) =>
        `${table.seats[w.seat].name} זוכה ב-${fmt(w.amount)}${w.handName ? ` (${w.handName})` : ""}`).join(" · ")
    : "";

  return (
    <div className="pk-wrap">
      <GameHead title="פוקר מול בוטים" icon="♠️" />
      {loaded && !me && <LoginNote />}
      <p className="muted" style={{ textAlign: "center", margin: "4px 0" }}>
        טקסס הולדם או אומהה מול 3 בוטים של המחשב (לא שחקנים אנושיים) · מטבעות וירטואליים בלבד, בלי ערך כספי
      </p>

      {!round || round.status === "COMPLETED" ? (
        <div className="panel">
          {round?.status === "COMPLETED" && (
            <p style={{ textAlign: "center", fontWeight: 900, fontSize: 18 }}>
              משכת <span className="num">{fmt(round.payout)}</span> מטבעות מהשולחן 🎉
            </p>
          )}
          <div className="pk-variants" role="group" aria-label="סוג משחק">
            <button type="button" className={variant === "holdem" ? "sel" : "ghost"}
              onClick={() => setVariant("holdem")} aria-pressed={variant === "holdem"}>♠️ טקסס הולדם (2 קלפים)</button>
            <button type="button" className={variant === "omaha" ? "sel" : "ghost"}
              onClick={() => setVariant("omaha")} aria-pressed={variant === "omaha"}>♦️ אומהה (4 קלפים)</button>
          </div>
          <p style={{ textAlign: "center", fontWeight: 800 }}>סכום כניסה לשולחן (בליינדים: {fmt(Math.max(1, Math.round(buyIn / 100)))}/{fmt(Math.max(2, Math.round(buyIn / 100) * 2))})</p>
          <div className="pk-buyins" role="group" aria-label="סכום כניסה">
            {BUYINS.map(b => (
              <button key={b} type="button" className={buyIn === b ? "sel" : "ghost"}
                onClick={() => setBuyIn(b)} aria-pressed={buyIn === b}>{fmt(b)}</button>
            ))}
          </div>
          {me && <p className="muted" style={{ textAlign: "center" }}>יתרה: <b className="num">{fmt(me.balance)}</b> מטבעות וירטואליים</p>}
          {config && !config.enabled && <p className="error" role="alert">המשחק מושבת כרגע על ידי המנהלים</p>}
          <button className="big" disabled={!me || busy || (config && !config.enabled)} onClick={start}>
            🪑 שב לשולחן מול 3 בוטים
          </button>
          {msg && <p className="error" role="alert">{msg}</p>}
        </div>
      ) : (
        <>
          <div className="pk-variants" role="group" aria-label="סוג משחק">
            <button type="button" disabled={handActive || busy}
              className={variant === "holdem" ? "sel" : "ghost"}
              onClick={() => setVariant("holdem")} aria-pressed={variant === "holdem"}>♠️ הולדם</button>
            <button type="button" disabled={handActive || busy}
              className={variant === "omaha" ? "sel" : "ghost"}
              onClick={() => setVariant("omaha")} aria-pressed={variant === "omaha"}>♦️ אומהה</button>
            <span className="muted" style={{ alignSelf: "center" }}>
              בליינדים <b className="num">{table.sb}/{table.bb}</b> · יד #{table.handNumber}
            </span>
          </div>

          <div className="pk-table">
            <div className="pk-bots">
              {table.seats.slice(1).map((s: any) => <SeatView key={s.id} seat={s} />)}
            </div>
            <div className="pk-board">
              {[0, 1, 2, 3, 4].map(i => <CardView key={i} c={hand?.board?.[i] ?? null} big />)}
            </div>
            <div className="pk-pot">קופה: <span className="num">{fmt(table.pot)}</span> 🪙</div>
            <div className="pk-street">
              {hand ? `${STREET_HE[hand.street]}${hand.complete ? " · היד הסתיימה" : ""}` : "לחץ על ״חלק יד״ כדי להתחיל"}
            </div>
            <div className="pk-player">
              <SeatView seat={table.seats[0]} big />
            </div>
            {table.playerHandName && handActive && !table.seats[0].folded && (
              <div className="pk-handname">היד שלך כרגע: {table.playerHandName}</div>
            )}
          </div>

          {winnersText && <div className="result-banner win" role="status">{winnersText}</div>}
          {msg && <p className="error" role="alert">{msg}</p>}

          {myTurn && legal && (
            <div className="panel">
              <div className="pk-actions">
                <button type="button" className="pk-fold" disabled={busy} onClick={() => move("fold")}>🏳️ התקפל</button>
                {legal.canCheck
                  ? <button type="button" disabled={busy} onClick={() => move("check")}>✋ צ׳ק</button>
                  : <button type="button" disabled={busy || !legal.canCall} onClick={() => move("call")}>
                      🪙 השווה {fmt(Math.min(legal.toCall, table.seats[0].stack))}
                    </button>}
                {legal.canRaise && (
                  <button type="button" disabled={busy} onClick={() => move("raise", raiseTo)}>
                    ⬆️ {hand.currentBet === 0 ? "הימר" : "העלה"} ל-{fmt(raiseTo)}
                  </button>
                )}
                <button type="button" className="pk-allin" disabled={busy} onClick={() => move("allin")}>
                  🔥 אול-אין {fmt(legal.maxRaiseTo)}
                </button>
              </div>
              {legal.canRaise && legal.maxRaiseTo > legal.minRaiseTo && (
                <>
                  <div className="pk-raise">
                    <input type="range" min={legal.minRaiseTo} max={legal.maxRaiseTo} step={table.bb}
                      value={Math.min(raiseTo, legal.maxRaiseTo)}
                      onChange={e => setRaiseTo(+e.target.value)} aria-label="סכום העלאה" />
                    <input type="number" min={legal.minRaiseTo} max={legal.maxRaiseTo} value={raiseTo || ""}
                      onChange={e => setRaiseTo(Math.max(0, Math.floor(+e.target.value || 0)))}
                      aria-label="סכום העלאה מדויק" />
                  </div>
                  <div className="pk-quick">
                    <button type="button" className="ghost" onClick={() => setRaiseTo(legal.minRaiseTo)}>מינימום</button>
                    <button type="button" className="ghost"
                      onClick={() => setRaiseTo(Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, hand.currentBet + Math.round(table.pot / 2))))}>חצי קופה</button>
                    <button type="button" className="ghost"
                      onClick={() => setRaiseTo(Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, hand.currentBet + table.pot)))}>קופה</button>
                    <button type="button" className="ghost" onClick={() => setRaiseTo(legal.maxRaiseTo)}>מקסימום</button>
                  </div>
                </>
              )}
            </div>
          )}

          {!handActive && (
            <div className="panel">
              {table.seats[0].stack > 0 ? (
                <button className="big" disabled={busy} onClick={deal}>
                  🃏 {table.handNumber === 0 ? "חלק יד ראשונה" : "יד הבאה"}
                </button>
              ) : (
                <p style={{ textAlign: "center", fontWeight: 900 }}>נגמרו הצ׳יפים בשולחן 😅 טען מחדש או משוך וסיים.</p>
              )}
              <div className="action-row" style={{ marginTop: 10 }}>
                <button type="button" className="ghost" disabled={busy} onClick={rebuy}>
                  ➕ טען {fmt(table.buyIn)} צ׳יפים
                </button>
                <button type="button" className="ghost" disabled={busy} onClick={cashout}>
                  💰 משוך {fmt(table.seats[0].stack)} וסיים
                </button>
              </div>
              <p className="muted" style={{ textAlign: "center", marginTop: 8 }}>
                סך הכניסות לשולחן: <b className="num">{fmt(table.totalIn)}</b> · הערימה שלך: <b className="num">{fmt(table.seats[0].stack)}</b>
              </p>
            </div>
          )}

          {hand?.log?.length > 0 && (
            <div className="pk-log" aria-label="מהלך היד">
              {hand.log.map((line: string, i: number) => <div key={i}>{line}</div>)}
            </div>
          )}
        </>
      )}

      <details className="panel">
        <summary style={{ fontWeight: 900, cursor: "pointer" }}>📖 איך משחקים ודירוג הידיים</summary>
        <p>
          אתה משחק מול <b>3 בוטים של המחשב</b> (מסומנים ״בוט״ — לא שחקנים אנושיים), במטבעות וירטואליים בלבד.
          בכל יד יש בליינד קטן וגדול, וארבעה סבבי הימורים: פרה־פלופ, פלופ (3 קלפים), טרן וריבר.
          אפשר להתקפל, לעשות צ׳ק, להשוות, להעלות או ללכת אול-אין. כששחקן אול-אין עם ערימה קטנה נוצרות קופות צד,
          ותיקו מחלק את הקופה שווה בשווה.
        </p>
        <p>
          <b>טקסס הולדם:</b> 2 קלפים ביד, היד הטובה ביותר מ־5 מתוך 7.
          <b> אומהה:</b> 4 קלפים ביד, וחייבים להשתמש בדיוק ב־2 מהיד + 3 מהלוח.
          הבוטים מחדשים ערימה כשהם נשארים בלי צ׳יפים. משיכה מהשולחן אפשרית בין ידיים ומחזירה את הערימה ליתרה.
        </p>
        <table className="pk-ranks"><tbody>
          {RANKINGS.map(([name, desc], i) => (
            <tr key={name}><td>{i + 1}. {name}</td><td>{desc}</td></tr>
          ))}
        </tbody></table>
      </details>
    </div>
  );
}
