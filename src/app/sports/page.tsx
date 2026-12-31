"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, idem } from "@/components/api";
import { selectionLabelHe } from "@/lib/football";
import "./extra.css";
import { ChipRow, fmt } from "@/components/gamekit";
import { setGlobalBalance } from "@/components/shell";
import { sfx } from "@/components/sound";
import { HelpButton } from "@/components/help";

const STATUS_HE: Record<string, string> = {
  SCHEDULED: "מתוכנן", LIVE: "משוחק עכשיו", FINISHED: "הסתיים",
  POSTPONED: "נדחה", CANCELLED: "בוטל", OPEN: "פתוח", CLOSED: "סגור", SETTLED: "הוכרע",
  PENDING: "ממתין", WON: "זכית 🎉", LOST: "לא זכית", VOID: "בוטל והוחזר",
};
const MARKET_HE: Record<string, string> = {
  "1X2": "תוצאת משחק", EXACT_SCORE: "תוצאה מדויקת", OVER_UNDER: "מעל/מתחת 2.5 שערים",
  BTTS: "שתי הקבוצות יבקיעו", DOUBLE_CHANCE: "סיכוי כפול",
  FIRST_GOAL: "שער ראשון", CORNERS: "קרנות", CARDS: "כרטיסים",
};
// Type-aware Hebrew selection label (shared with the match center).
const SEL_HE = (m: any, sel: string, type = "1X2") =>
  selectionLabelHe(type, sel, m.homeTeam.name, m.awayTeam.name);

function windowState(m: any, now: number) {
  const start = new Date(m.startsAt).getTime();
  if (now < start - 48 * 3600e3) return { state: "before" as const, ms: start - 48 * 3600e3 - now };
  if (now < start - 10 * 60e3) return { state: "open" as const, ms: start - 10 * 60e3 - now };
  return { state: "closed" as const, ms: 0 };
}
/** Digital countdown DD:HH:MM:SS — gold boxes, Hebrew label above each unit. */
function CountdownBoxes({ ms }: { ms: number }) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const parts: [string, number][] = [
    ["ימים", Math.floor(s / 86400)],
    ["שעות", Math.floor((s % 86400) / 3600)],
    ["דקות", Math.floor((s % 3600) / 60)],
    ["שניות", s % 60],
  ];
  return (
    <span className="cd-boxes" dir="ltr" role="timer"
      aria-label={parts.map(([l, v]) => `${v} ${l}`).join(", ")}>
      {parts.map(([label, v], i) => (
        <span className="cd-unit" key={label}>
          {i > 0 && <span className="cd-sep" aria-hidden="true">:</span>}
          <span className="cd-col">
            <small className="cd-label">{label}</small>
            <span className="cd-num num">{String(v).padStart(2, "0")}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function Sports() {
  const [data, setData] = useState<any>(null);
  const [sel, setSel] = useState<any>(null);
  const [stake, setStake] = useState(50);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [myPreds, setMyPreds] = useState<any[]>([]);
  const [now, setNow] = useState(Date.now());
  const loadRef = useRef<() => void>(() => {});

  const load = () => {
    api("/api/sports").then(setData).catch(e => setErr(e.message));
    api("/api/wallet").then(d => setMyPreds(d.predictions || [])).catch(() => {});
  };
  loadRef.current = load;
  useEffect(load, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  // Auto-refresh every 60s while anything is live or starting soon.
  useEffect(() => {
    const t = setInterval(() => {
      const ms = data?.matches || [];
      const active = ms.some((m: any) => m.status === "LIVE" ||
        (m.status === "SCHEDULED" && new Date(m.startsAt).getTime() - Date.now() < 3 * 3600e3));
      if (active) loadRef.current();
    }, 60_000);
    return () => clearInterval(t);
  }, [data]);

  const matches = data?.matches || [];
  const live = matches.filter((m: any) => m.status === "LIVE");
  const upcoming = matches.filter((m: any) => m.status === "SCHEDULED");
  const results = matches.filter((m: any) => ["FINISHED", "POSTPONED", "CANCELLED"].includes(m.status))
    .sort((a: any, b: any) => +new Date(b.startsAt) - +new Date(a.startsAt)).slice(0, 20);
  const standings = data?.standings || [];

  async function place() {
    if (!sel || busy) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      const d = await api("/api/predictions", { marketId: sel.market.id, stake, idempotencyKey: idem() });
      sfx("win");
      setMsg(`✅ התחזית נקלטה! תשלום אפשרי: ${fmt(d.prediction.potentialPayout)} מטבעות וירטואליים (יחס ${sel.market.odds} נשמר).`);
      setSel(null);
      const me = await api("/api/auth/me").catch(() => null);
      if (me) setGlobalBalance(me.user.balance);
      load();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  const matchCard = (m: any) => {
    const w = windowState(m, now);
    const canBet = m.status === "SCHEDULED" && w.state === "open";
    return (
      <div className="match-card" key={m.id}>
        <div className="match-teams">
          <div className="team">
            {m.homeTeam.logoUrl && <img className="team-logo" src={m.homeTeam.logoUrl} alt="" loading="lazy" />}
            {m.homeTeam.name}
          </div>
          <div className="vs">{m.homeScore !== null && m.homeScore !== undefined
            ? <span className="num">{m.homeScore}–{m.awayScore}</span> : "נגד"}</div>
          <div className="team">
            {m.awayTeam.logoUrl && <img className="team-logo" src={m.awayTeam.logoUrl} alt="" loading="lazy" />}
            {m.awayTeam.name}
          </div>
        </div>
        <p className="match-meta">
          {m.league?.name ? `${m.league.name} · ` : ""}
          {m.round ? `${m.round.replace("Regular Season", "מחזור")} · ` : ""}
          {new Date(m.startsAt).toLocaleString("he-IL", { dateStyle: "medium", timeStyle: "short" })}
        </p>
        <p className="window-note">
          {m.status === "LIVE" && <span className="live-badge"><i /> חי{m.minute != null ? ` · דקה ${m.minute}׳` : ""}</span>}
          {m.status === "SCHEDULED" && w.state === "before" && <span className="cd-wrap">🕐 ההימורים נפתחים בעוד <CountdownBoxes ms={w.ms} /></span>}
          {m.status === "SCHEDULED" && w.state === "open" && <span className="cd-wrap">🟢 ההימורים פתוחים · נסגרים בעוד <CountdownBoxes ms={w.ms} /></span>}
          {m.status === "SCHEDULED" && w.state === "closed" && <>🔒 ההימורים נסגרו</>}
          {m.status !== "SCHEDULED" && m.status !== "LIVE" && (STATUS_HE[m.status] || m.status)}
        </p>
        {m.markets.some((mk: any) => mk.type === "1X2") ? (
          <div className="odds-grid">
            {m.markets.filter((mk: any) => mk.type === "1X2")
              .sort((a: any, b: any) => "1X2".indexOf(a.selection) - "1X2".indexOf(b.selection)).map((mk: any) => (
              <button key={mk.id} type="button"
                className={`odds-btn ${sel?.market.id === mk.id ? "sel" : ""}`}
                disabled={!canBet || mk.status !== "OPEN"}
                onClick={() => { sfx("chip"); setSel(sel?.market.id === mk.id ? null : { match: m, market: mk }); setMsg(""); setErr(""); }}>
                <span>{MARKET_HE[mk.type] || mk.type} · {SEL_HE(m, mk.selection)}</span>
                <b className="num">{mk.odds}</b>
                {mk.status !== "OPEN" && m.status === "SCHEDULED" && <span>{STATUS_HE[mk.status] || mk.status}</span>}
              </button>
            ))}
          </div>
        ) : m.status === "SCHEDULED" && <p className="muted" style={{ textAlign: "center" }}>אין עדיין שווקי תחזית למשחק זה.</p>}
        <Link className="match-center-link" href={`/sports/match?id=${encodeURIComponent(m.id)}`}>
          📊 מרכז המשחק — הרכבים, אירועים, סטטיסטיקה וכל השווקים
        </Link>
      </div>
    );
  };

  return (<>
    <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><h1 style={{margin:0}}>⚽ ליגת העל — ספורט ותחזיות</h1><HelpButton topicKey="sports" /></div>
    <p className="muted">ההימורים נפתחים 48 שעות לפני שריקת הפתיחה
      ונסגרים 10 דקות לפניה. היחס נשמר ברגע ההשתתפות, וההכרעה מתבצעת אוטומטית בסיום המשחק.</p>
    {data?.sync?.lastSyncAt && (
      <p className="muted" style={{ fontSize: 13 }}>
        עודכן לאחרונה: {new Date(data.sync.lastSyncAt).toLocaleString("he-IL", { timeStyle: "short", dateStyle: "short" })}
      </p>
    )}
    {msg && <p className="ok" role="status">{msg}</p>}
    {err && <p className="error" role="alert">{err}</p>}

    {data && matches.length === 0 && (
      <div className="panel empty-state">
        <div className="big-ic">⚽</div>
        <h2>עדיין אין משחקים במערכת</h2>
        <p className="muted">{data.sync?.configured
          ? "מקור הנתונים מחובר — המשחקים יופיעו כאן אחרי הסנכרון הראשון."
          : "מנהל המערכת עדיין לא חיבר את מקור נתוני ליגת העל. ברגע שיחובר, לוח המשחקים, התוצאות החיות והטבלה יופיעו כאן אוטומטית."}</p>
      </div>
    )}
    {!data && !err && <div className="panel empty-state"><p className="muted">טוען משחקים…</p></div>}

    {live.length > 0 && (<><h2 className="section-title">🔴 משחקים חיים</h2>{live.map(matchCard)}</>)}
    {upcoming.length > 0 && (<><h2 className="section-title">📅 משחקים קרובים</h2>{upcoming.map(matchCard)}</>)}

    {standings.length > 0 && (<>
      <h2 className="section-title">🏆 טבלת ליגת העל</h2>
      <p className="muted" style={{ margin: "0 0 8px" }}>הטבלה מחושבת אצלנו מתוצאות המשחקים שהסתיימו.</p>
      <div className="panel standings-wrap">
        <table className="standings">
          <thead><tr><th>#</th><th style={{ textAlign: "start" }}>קבוצה</th><th>מש׳</th><th>נ׳</th><th>ת׳</th><th>ה׳</th><th>הפרש</th><th>נק׳</th></tr></thead>
          <tbody>
            {standings.map((r: any) => (
              <tr key={r.teamId || r.teamExternalId || r.name}>
                <td className="num">{r.rank}</td>
                <td className="team-cell">{r.logoUrl && <img src={r.logoUrl} alt="" loading="lazy" />}{r.name}</td>
                <td className="num">{r.played}</td><td className="num">{r.win}</td>
                <td className="num">{r.draw}</td><td className="num">{r.lose}</td>
                <td className="num">{r.goalsDiff > 0 ? `+${r.goalsDiff}` : r.goalsDiff}</td>
                <td className="num"><b>{r.points}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>)}

    {results.length > 0 && (<><h2 className="section-title">✅ תוצאות אחרונות</h2>{results.map(matchCard)}</>)}

    {sel && (
      <div className="bet-slip" role="region" aria-label="תלוש תחזית">
        <b style={{ fontSize: 17 }}>🧾 תלוש תחזית</b>
        <p style={{ margin: "6px 0" }}>
          {sel.match.homeTeam.name} נגד {sel.match.awayTeam.name}<br />
          {MARKET_HE[sel.market.type] || sel.market.type} · <b>{SEL_HE(sel.match, sel.market.selection, sel.market.type)}</b>
          {" · יחס "}<b className="num">{sel.market.odds}</b>
        </p>
        <div className="bet-row">
          <label style={{ fontWeight: 800, color: "var(--gold3)" }}>סכום
            <input type="number" inputMode="numeric" min={1} value={stake || ""}
              onChange={e => setStake(Math.max(0, Math.floor(+e.target.value || 0)))} />
          </label>
          <span className="muted">תשלום אפשרי: <b className="num">{fmt(Math.floor(stake * sel.market.odds))}</b> מטבעות</span>
        </div>
        <ChipRow value={stake} onPick={setStake} />
        <div className="action-row">
          <button disabled={busy || stake < 1} onClick={place}>{busy ? "שולח…" : "✅ אישור תחזית"}</button>
          <button className="ghost" disabled={busy} onClick={() => setSel(null)}>ביטול</button>
        </div>
      </div>
    )}

    {myPreds.length > 0 && (<>
      <h2 className="section-title">🧾 התחזיות שלי</h2>
      <div className="panel">
        {myPreds.map((p: any) => (
          <div className="ledger-row" key={p.id}>
            <span>
              {p.market?.match?.homeTeam?.name} נגד {p.market?.match?.awayTeam?.name}<br />
              <small className="muted">{p.market ? `${MARKET_HE[p.market.type] || p.market.type} · ${SEL_HE(p.market.match, p.market.selection, p.market.type)}` : ""} · יחס <span className="num">{p.oddsAtPlacement}</span>
                {" · "}{STATUS_HE[p.status] || p.status}</small>
            </span>
            <span className="amt num">{fmt(p.stake)} → {fmt(p.potentialPayout)}</span>
          </div>
        ))}
      </div>
    </>)}
  </>);
}
