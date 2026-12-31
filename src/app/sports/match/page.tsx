"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { api, idem } from "@/components/api";
import { ChipRow, fmt } from "@/components/gamekit";
import { setGlobalBalance } from "@/components/shell";
import { sfx } from "@/components/sound";
import { MARKET_LABEL_HE, MARKET_TYPES, selectionLabelHe } from "@/lib/football";
import "../extra.css";

const STATUS_HE: Record<string, string> = {
  SCHEDULED: "מתוכנן", LIVE: "משוחק עכשיו", FINISHED: "הסתיים",
  POSTPONED: "נדחה — התחזיות בוטלו והמטבעות הוחזרו",
  CANCELLED: "בוטל — התחזיות בוטלו והמטבעות הוחזרו",
  OPEN: "פתוח", CLOSED: "סגור", SETTLED: "הוכרע", VOID: "בוטל והוחזר",
};
const PERIOD_HE: Record<string, string> = {
  ALL: "כל המשחק", FullTime: "כל המשחק", full_time: "כל המשחק",
  FirstHalf: "מחצית ראשונה", SecondHalf: "מחצית שנייה",
  "1H": "מחצית ראשונה", "2H": "מחצית שנייה",
};
const EVENT_ICON: Record<string, string> = {
  goal: "⚽", own_goal: "⚽", penalty: "🎯", penalty_goal: "🎯", penalty_missed: "❌",
  yellow_card: "🟨", red_card: "🟥", second_yellow: "🟨🟥", substitution: "🔁", var: "📺",
};

function windowState(m: any, now: number) {
  const start = new Date(m.startsAt).getTime();
  if (now < start - 48 * 3600e3) return "before";
  if (now < start - 10 * 60e3) return "open";
  return "closed";
}

function Section({ title, section, children }: { title: string; section: any; children: (data: any) => React.ReactNode }) {
  return (
    <>
      <h2 className="section-title">{title}</h2>
      <div className="panel">
        {section?.available ? children(section.data) : <p className="mc-unavailable">{section?.reason || "לא זמין"}</p>}
      </div>
    </>
  );
}

function LineupSide({ side }: { side: any }) {
  const players = (list: any[]) => (
    <ul className="mc-players">
      {list.map((p: any, i: number) => (
        <li key={`${p.name}-${i}`}>
          <span className="mc-shirt num">{p.shirt || "–"}</span>
          <span>{p.name}{p.captain ? " (קפטן)" : ""}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mc-lineup-side">
      <h3>{side.teamName}</h3>
      <p className="mc-note" style={{ margin: 0 }}>
        {side.formation ? <>מערך <span className="num">{side.formation}</span> · </> : null}
        {side.confirmed ? "הרכב רשמי" : "הרכב משוער — טרם אושר רשמית"}
        {side.coach ? ` · מאמן: ${side.coach}` : ""}
      </p>
      {players(side.starters)}
      {side.subs.length > 0 && (<><p className="mc-subs-title">ספסל</p>{players(side.subs)}</>)}
    </div>
  );
}

function MatchCenterInner() {
  const id = useSearchParams().get("id") || "";
  const [data, setData] = useState<any>(null);
  const [sel, setSel] = useState<any>(null);
  const [stake, setStake] = useState(50);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const loadRef = useRef<() => void>(() => {});

  const load = () => {
    if (!id) return;
    api(`/api/sports/match?id=${encodeURIComponent(id)}`).then(setData).catch((e) => setErr(e.message));
  };
  loadRef.current = load;
  useEffect(load, [id]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  // Refresh while live (score/events come from the periodic sync, not a live feed).
  useEffect(() => {
    if (data?.match?.status !== "LIVE") return;
    const t = setInterval(() => loadRef.current(), 60_000);
    return () => clearInterval(t);
  }, [data?.match?.status]);

  async function place() {
    if (!sel || busy) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      const d = await api("/api/predictions", { marketId: sel.id, stake, idempotencyKey: idem() });
      sfx("win");
      setMsg(`✅ התחזית נקלטה! תשלום אפשרי: ${fmt(d.prediction.potentialPayout)} מטבעות וירטואליים (יחס ${sel.odds} נשמר).`);
      setSel(null);
      const me = await api("/api/auth/me").catch(() => null);
      if (me) setGlobalBalance(me.user.balance);
      load();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  if (!data) {
    return (<>
      <Link className="mc-back" href="/sports">→ חזרה למשחקים</Link>
      {err ? <p className="error" role="alert">{err}</p>
        : <div className="panel empty-state"><p className="muted">טוען מרכז משחק…</p></div>}
    </>);
  }

  const m = data.match;
  const center = data.center || {};
  const w = windowState(m, now);
  const canBet = m.status === "SCHEDULED" && w === "open";
  const groups = MARKET_TYPES
    .map((type) => ({ type, markets: (m.markets || []).filter((mk: any) => mk.type === type) }))
    .filter((g) => g.markets.length);
  // Admin-created market types beyond the auto-settled set, grouped as-is.
  for (const mk of m.markets || []) {
    if ((MARKET_TYPES as readonly string[]).includes(mk.type)) continue;
    const g = groups.find((x) => x.type === mk.type) as any;
    if (g) g.markets.push(mk); else groups.push({ type: mk.type, markets: [mk] } as any);
  }

  const statBar = (home: string, away: string) => {
    const h = parseFloat(home), a = parseFloat(away);
    if (!isFinite(h) || !isFinite(a) || h + a <= 0) return null;
    const hp = Math.round((h / (h + a)) * 100);
    return (
      <div className="mc-stat-bar" aria-hidden="true">
        <i className="home" style={{ width: `${hp}%` }} />
        <i className="away" style={{ width: `${100 - hp}%` }} />
      </div>
    );
  };

  return (<>
    <Link className="mc-back" href="/sports">→ חזרה למשחקים</Link>
    <div className="match-card">
      <div className="match-teams">
        <div className="team">
          {m.homeTeam.logoUrl && <img className="team-logo" src={m.homeTeam.logoUrl} alt="" loading="lazy" />}
          {m.homeTeam.name}
        </div>
        <div className="mc-score num">
          {m.homeScore !== null && m.homeScore !== undefined ? `${m.homeScore}–${m.awayScore}` : "נגד"}
        </div>
        <div className="team">
          {m.awayTeam.logoUrl && <img className="team-logo" src={m.awayTeam.logoUrl} alt="" loading="lazy" />}
          {m.awayTeam.name}
        </div>
      </div>
      <p className="match-meta">
        {m.league?.name ? `${m.league.name} · ` : ""}
        {new Date(m.startsAt).toLocaleString("he-IL", { dateStyle: "medium", timeStyle: "short" })}
      </p>
      <p className="window-note">
        {m.status === "LIVE"
          ? <span className="live-badge"><i /> חי{m.minute != null ? ` · דקה ${m.minute}׳ (משוערת)` : ""}</span>
          : STATUS_HE[m.status] || m.status}
        {m.status === "SCHEDULED" && w === "before" && " · ההימורים נפתחים 48 שעות לפני שריקת הפתיחה"}
        {m.status === "SCHEDULED" && w === "open" && " · 🟢 ההימורים פתוחים, נסגרים 10 דקות לפני שריקת הפתיחה"}
        {m.status === "SCHEDULED" && w === "closed" && " · 🔒 ההימורים נסגרו"}
      </p>
      {m.status === "LIVE" && (
        <p className="mc-note" style={{ textAlign: "center" }}>
          שידור נתונים חי מלא אינו זמין בתוכנית החינמית של מקור הנתונים — התוצאה והאירועים מתעדכנים מהסנכרון התקופתי ועלולים להתעכב.
        </p>
      )}
    </div>

    {msg && <p className="ok" role="status">{msg}</p>}
    {err && <p className="error" role="alert">{err}</p>}

    <h2 className="section-title">🎯 תחזיות למשחק</h2>
    {groups.length === 0 && <div className="panel"><p className="mc-unavailable">אין עדיין שווקי תחזית למשחק זה.</p></div>}
    {groups.map((g) => (
      <div className={`mc-market-group ${g.type === "EXACT_SCORE" ? "exact" : ""}`} key={g.type}>
        <h3>{MARKET_LABEL_HE[g.type] || g.type}</h3>
        {g.type === "EXACT_SCORE" && (
          <p className="mc-note" style={{ margin: "0 2px 8px" }}>
            אם המשחק יסתיים בתוצאה שאינה ברשימה — כל בחירות התוצאה המדויקת מפסידות.
          </p>
        )}
        <div className="odds-grid">
          {g.markets.map((mk: any) => (
            <button key={mk.id} type="button"
              className={`odds-btn ${sel?.id === mk.id ? "sel" : ""}`}
              disabled={!canBet || mk.status !== "OPEN"}
              onClick={() => { sfx("chip"); setSel(sel?.id === mk.id ? null : mk); setMsg(""); setErr(""); }}>
              <span>{selectionLabelHe(mk.type, mk.selection, m.homeTeam.name, m.awayTeam.name)}</span>
              <b className="num">{mk.odds}</b>
              {mk.status !== "OPEN" && <span>{STATUS_HE[mk.status] || mk.status}{mk.result ? ` · ${mk.result === "WIN" ? "זכה" : mk.result === "LOSE" ? "הפסיד" : ""}` : ""}</span>}
            </button>
          ))}
        </div>
      </div>
    ))}

    {sel && (
      <div className="bet-slip" role="region" aria-label="תלוש תחזית">
        <b style={{ fontSize: 17 }}>🧾 תלוש תחזית</b>
        <p style={{ margin: "6px 0" }}>
          {m.homeTeam.name} נגד {m.awayTeam.name}<br />
          {MARKET_LABEL_HE[sel.type] || sel.type} ·{" "}
          <b>{selectionLabelHe(sel.type, sel.selection, m.homeTeam.name, m.awayTeam.name)}</b>
          {" · יחס "}<b className="num">{sel.odds}</b>
        </p>
        <div className="bet-row">
          <label style={{ fontWeight: 800, color: "var(--gold3)" }}>סכום
            <input type="number" inputMode="numeric" min={1} value={stake || ""}
              onChange={(e) => setStake(Math.max(0, Math.floor(+e.target.value || 0)))} />
          </label>
          <span className="muted">תשלום אפשרי: <b className="num">{fmt(Math.floor(stake * sel.odds))}</b> מטבעות</span>
        </div>
        <ChipRow value={stake} onPick={setStake} />
        <div className="action-row">
          <button disabled={busy || stake < 1} onClick={place}>{busy ? "שולח…" : "✅ אישור תחזית"}</button>
          <button className="ghost" disabled={busy} onClick={() => setSel(null)}>ביטול</button>
        </div>
      </div>
    )}

    <Section title="⏱️ אירועי המשחק" section={center.events}>
      {(events: any[]) => events.length === 0
        ? <p className="mc-unavailable">אין אירועים עדיין.</p>
        : (
          <ul className="mc-events">
            {events.map((e: any, i: number) => (
              <li key={i} className={e.side === "away" ? "away" : ""}>
                <span className="mc-min num">{e.minute}{e.added ? `+${e.added}` : ""}׳</span>
                <span className="mc-ev-main">
                  {EVENT_ICON[e.type] || "•"} <b>{e.typeHe}</b>
                  {e.ownGoal && e.type !== "own_goal" ? " (עצמי)" : ""}
                  {e.penalty && !String(e.type).includes("penalty") ? " (פנדל)" : ""}
                  {e.player ? ` — ${e.player}` : ""}
                  {e.subIn ? ` ← נכנס: ${e.subIn}` : ""}
                  {e.side ? <span className="muted"> · {e.side === "home" ? m.homeTeam.name : m.awayTeam.name}</span> : null}
                </span>
                {e.scoreHome != null && e.scoreAway != null && (
                  <span className="mc-ev-score num">{e.scoreHome}–{e.scoreAway}</span>
                )}
              </li>
            ))}
          </ul>
        )}
    </Section>

    <Section title="📊 סטטיסטיקה" section={center.stats}>
      {(periods: any[]) => (<>
        <div className="mc-stat-vals" style={{ marginBottom: 6 }}>
          <span>{m.homeTeam.name}</span><span className="mc-stat-title" /><span>{m.awayTeam.name}</span>
        </div>
        {periods.map((p: any, pi: number) => (
          <div key={pi}>
            {periods.length > 1 && <p className="mc-stat-group-name">{PERIOD_HE[p.period] || p.period}</p>}
            {p.groups.map((g: any, gi: number) => (
              <div key={gi}>
                {g.name && <p className="mc-stat-group-name">{g.name}</p>}
                {g.items.map((item: any, ii: number) => (
                  <div className="mc-stat-row" key={ii}>
                    <div className="mc-stat-vals">
                      <span className="num">{item.home}</span>
                      <span className="mc-stat-title">{item.title}</span>
                      <span className="num">{item.away}</span>
                    </div>
                    {statBar(item.home, item.away)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </>)}
    </Section>

    <Section title="👥 הרכבים" section={center.lineups}>
      {(lineups: any) => (
        <div className="mc-lineups">
          <LineupSide side={{ ...lineups.home, teamName: lineups.home.teamName || m.homeTeam.name }} />
          <LineupSide side={{ ...lineups.away, teamName: lineups.away.teamName || m.awayTeam.name }} />
        </div>
      )}
    </Section>

    <Section title="🤝 מפגשים קודמים" section={center.h2h}>
      {(h2h: any) => (<>
        <div className="mc-h2h-summary">
          <div><b className="num">{h2h.homeWins}</b><span>ניצחונות {m.homeTeam.name}</span></div>
          <div><b className="num">{h2h.draws}</b><span>תיקו</span></div>
          <div><b className="num">{h2h.awayWins}</b><span>ניצחונות {m.awayTeam.name}</span></div>
        </div>
        <p className="mc-note" style={{ textAlign: "center" }}>סך הכול <span className="num">{h2h.total}</span> מפגשים קודמים לפי מקור הנתונים.</p>
        {h2h.recent.map((r: any, i: number) => (
          <div className="ledger-row" key={i}>
            <span>
              {r.homeName} נגד {r.awayName}
              {r.timeUtc && <><br /><small className="muted">{new Date(r.timeUtc).toLocaleDateString("he-IL", { dateStyle: "medium" })}</small></>}
            </span>
            <span className="amt num">
              {r.scoreHome != null && r.scoreAway != null ? `${r.scoreHome}–${r.scoreAway}` : "—"}
            </span>
          </div>
        ))}
      </>)}
    </Section>
  </>);
}

/** Match id via ?id= so the page works in static export (GitHub Pages). */
export default function MatchCenter() {
  return <Suspense fallback={<div className="panel empty-state"><p className="muted">טוען…</p></div>}><MatchCenterInner /></Suspense>;
}
