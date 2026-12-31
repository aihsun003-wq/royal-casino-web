"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api , appPath } from "@/components/api";
import { ChipRow, fmt } from "@/components/gamekit";
import { sfx } from "@/components/sound";
import { HelpButton } from "@/components/help";

const LEDGER_HE: Record<string, string> = {
  admin_grant: "הענקת מנהל", admin_remove: "הסרת מנהל", game_bet: "הימור במשחק",
  game_payout: "זכייה במשחק", prediction_stake: "תחזית ספורט", prediction_payout: "זכיית תחזית",
  mission_reward: "פרס משימה", tournament_prize: "פרס טורניר", adjustment: "תיקון",
};
const GAME_HE: Record<string, string> = {
  roulette: "🎡 רולטה", blackjack: "🃏 בלאק ג׳ק", crash: "🚀 קרראש", mines: "💣 מוקשים",
  slots: "🎰 מכונת מזל", plinko: "🔴 פלינקו", dice: "🎲 קוביות", wheel: "🎯 גלגל מזל",
};

/** Build a t.me link with prefilled text when ADMIN_TELEGRAM_URL is a Telegram link. */
function telegramRequestUrl(base: string, text: string): string {
  try {
    const u = new URL(base);
    if (u.hostname === "t.me" || u.hostname === "telegram.me") {
      u.searchParams.set("text", text);
      return u.toString();
    }
  } catch {}
  return base;
}

export default function Dashboard() {
  const [me, setMe] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [eng, setEng] = useState<any>(null);
  const [cfg, setCfg] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [link, setLink] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [reqAmount, setReqAmount] = useState(500);
  const load = async () => {
    try {
      setMe((await api("/api/auth/me")).user);
      setWallet(await api("/api/wallet"));
      setEng(await api("/api/engagement"));
      setCfg(await api("/api/config"));
    } catch (e: any) { setMsg(e.message); }
  };
  useEffect(() => { load(); }, []);

  async function changePassword() {
    setPwMsg(""); setPwErr("");
    if (newPw.length < 6) return setPwErr("הסיסמה החדשה חייבת לפחות 6 תווים");
    if (newPw !== newPw2) return setPwErr("הסיסמאות החדשות אינן זהות");
    try {
      const d = await api("/api/auth/change-password", { currentPassword: curPw, newPassword: newPw });
      setPwMsg(d.message || "הסיסמה הוחלפה בהצלחה");
      setCurPw(""); setNewPw(""); setNewPw2("");
    } catch (e: any) { setPwErr(e.message); }
  }

  if (!me) return (
    <div className="panel login-note">
      <h1>👛 ארנק ופרופיל</h1>
      <p className="muted">{msg ? "כדי לראות את הארנק צריך להתחבר." : "טוען…"}</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <Link className="btn" href="/login">התחברות</Link>
        <Link className="btn ghost" href="/register">הרשמה</Link>
      </div>
    </div>
  );

  return (<>
    <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><h1 style={{margin:0}}>שלום {me.username} 👑</h1><HelpButton topicKey="wallet" /></div>
    <div className="panel balance-hero">
      <div className="muted">היתרה שלך</div>
      <div className="amount num">{fmt(eng?.balance ?? me.balance)}</div>
      <div className="muted">מטבעות</div>
      <p style={{ fontSize: 17, fontWeight: 700 }}>לקבלת מטבעות פנה למנהל בפרטי.</p>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <label style={{ fontWeight: 800, color: "var(--gold3)" }}>כמות מטבעות
          <input type="number" inputMode="numeric" min={1} value={reqAmount || ""}
            onChange={e => setReqAmount(Math.max(0, Math.floor(+e.target.value || 0)))} />
        </label>
        <ChipRow value={reqAmount} onPick={setReqAmount} />
        {cfg?.adminTelegramUrl && reqAmount >= 1 ? (
          <div className="req-row">
            <a className="btn" target="_blank" rel="noreferrer" onClick={() => sfx("click")}
              href={telegramRequestUrl(cfg.adminTelegramUrl, `שלום, אני ${me.username} ואני מבקש להוסיף ${reqAmount} מטבעות`)}>
              ➕ בקשת הוספת מטבעות
            </a>
            <a className="btn ghost" target="_blank" rel="noreferrer" onClick={() => sfx("click")}
              href={telegramRequestUrl(cfg.adminTelegramUrl, `שלום, אני ${me.username} ואני מבקש להסיר ${reqAmount} מטבעות מהיתרה שלי`)}>
              ➖ בקשת הסרת מטבעות
            </a>
          </div>
        ) : cfg?.adminTelegramUrl
          ? <p className="disclaimer">בחר כמות מטבעות כדי לשלוח בקשה למנהל.</p>
          : <p className="disclaimer">קישור המנהל עדיין לא הוגדר בשרת — פנה למנהל בפרטי ב-Telegram.</p>}
        <p className="muted" style={{ fontSize: 13 }}>הלחיצה פותחת צ׳אט עם המנהל ב-Telegram עם הודעה מוכנה — רק צריך ללחוץ שליחה. המנהל מעדכן את היתרה ידנית.</p>
      </div>
    </div>

    <div className="grid">
      <div className="card"><h2>⭐ רמה ו-VIP</h2>
        <div className="stat-strip" style={{ justifyContent: "flex-start" }}>
          <span className="stat">רמה <span className="num">{eng?.level}</span></span>
          <span className="stat"><span className="num">{fmt(eng?.xp ?? 0)}</span> XP</span>
          <span className="stat">דרגת {eng?.vipTier}</span>
        </div>
        <p className="muted">משחקים: <span className="num">{eng?.stats.totalGames}</span> ·
          זכיות: <span className="num">{eng?.stats.wins}</span> ·
          רווח נקי: <span className="num">{fmt(eng?.stats.netProfit ?? 0)}</span> ·
          הזכייה הגדולה: <span className="num">{fmt(eng?.stats.biggestWin ?? 0)}</span></p>
      </div>
      <div className="card"><h2>✈️ Telegram</h2>
        <p>{me.telegramLinked ? "החשבון מקושר לבוט ✅ אותה יתרה גם שם." : "החשבון עדיין לא מקושר לבוט."}</p>
        {!me.telegramLinked && (
          <button className="ghost" onClick={async () => {
            try { const d = await api("/api/telegram/link-code", {}); setLink(d.instructions); }
            catch (e: any) { setMsg(e.message); }
          }}>הפק קוד קישור ל-Telegram</button>
        )}
        {link && <p className="ok">{link}</p>}
      </div>
    </div>

    {msg && <p className="error" role="alert">{msg}</p>}

    <div className="card"><h2>🔐 החלפת סיסמה</h2>
      <label>סיסמה נוכחית
        <input type="password" autoComplete="current-password" value={curPw} onChange={e => setCurPw(e.target.value)} /></label>
      <label>סיסמה חדשה (לפחות 6 תווים)
        <input type="password" autoComplete="new-password" value={newPw} onChange={e => setNewPw(e.target.value)} /></label>
      <label>אישור סיסמה חדשה
        <input type="password" autoComplete="new-password" value={newPw2} onChange={e => setNewPw2(e.target.value)} /></label>
      {pwErr && <p className="error" role="alert">{pwErr}</p>}
      {pwMsg && <p className="ok" role="status">{pwMsg}</p>}
      <button onClick={changePassword} disabled={!curPw || !newPw || !newPw2}>החלף סיסמה</button>
      <p className="muted">החלפת סיסמה מנתקת חיבורים במכשירים אחרים.</p>
    </div>

    <div className="card"><h2>🧾 היסטוריית ארנק</h2>
      {wallet?.ledger.map((l: any) => (
        <div className="ledger-row" key={l.id}>
          <span>{LEDGER_HE[l.type] || l.type}
            {l.reason ? <><br /><small className="muted">{l.reason}</small></> : null}
            <br /><small className="muted">{new Date(l.createdAt).toLocaleString("he-IL")} · יתרה אחרי: <span className="num">{fmt(l.balanceAfter)}</span></small>
          </span>
          <span className={`amt num ${l.amount >= 0 ? "plus" : "minus"}`}>{l.amount >= 0 ? "+" : ""}{fmt(l.amount)}</span>
        </div>
      ))}
      {!wallet?.ledger.length && <p className="muted">אין עדיין תנועות. לקבלת מטבעות פנה למנהל בפרטי.</p>}
    </div>

    <div className="card"><h2>🎰 היסטוריית משחקים</h2>
      {wallet?.rounds.map((r: any) => (
        <div className="ledger-row" key={r.id}>
          <span>{GAME_HE[r.game] || r.game}
            <br /><small className="muted">{new Date(r.createdAt).toLocaleString("he-IL")}</small></span>
          <span className={`amt num ${r.payout - r.bet >= 0 ? "plus" : "minus"}`}>
            {fmt(r.bet)} → {fmt(r.payout)}
          </span>
        </div>
      ))}
      {!wallet?.rounds.length && <p className="muted">אין עדיין משחקים. <Link href="/games">ללובי המשחקים</Link></p>}
    </div>

    <p style={{ textAlign: "center" }}>
      <button className="ghost" onClick={async () => { await api("/api/auth/logout", {}); location.href = appPath("/"); }}>
        התנתק
      </button>
    </p>
  </>);
}
