"use client";
import { useEffect, useState } from "react";
import { api, idem, apiUrl } from "@/components/api";
import {
  gameLabel, ledgerSentence, auditSentence, marketLabel,
  MARKET_STATUS_LABELS, SETTLE_LABELS, fmtAdminDate,
} from "@/lib/adminLabels";

function Section({ title, icon, hint, open, onToggle, children }: any) {
  return (
    <section className="card adm-section">
      <button type="button" className="adm-head" onClick={onToggle} aria-expanded={open}>
        <span className="adm-title">{icon} {title}</span>
        <span className="adm-chevron">{open ? "▲" : "▼"}</span>
      </button>
      {hint && <p className="adm-hint">{hint}</p>}
      {open && <div className="adm-body">{children}</div>}
    </section>
  );
}

function StatusCard({ ok, title, detail, fix }: { ok: boolean; title: string; detail: string; fix?: string }) {
  return (
    <div className={`adm-status ${ok ? "ok" : "bad"}`}>
      <div className="adm-status-top"><span>{ok ? "✅" : "❌"}</span><b>{title}</b></div>
      <p>{detail}</p>
      {!ok && fix && <p className="adm-fix">מה לעשות: {fix}</p>}
    </div>
  );
}

export default function Admin() {
  const [reports, setReports] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [sports, setSports] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [aiActions, setAiActions] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [prompt, setPrompt] = useState(""); const [answer, setAnswer] = useState("");
  const [amount, setAmount] = useState(500); const [reason, setReason] = useState("");
  const [userSearch, setUserSearch] = useState(""); const [histSearch, setHistSearch] = useState("");
  const [showTech, setShowTech] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ status: true, users: true });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetCount, setResetCount] = useState(10);
  const [resetBusy, setResetBusy] = useState(false);
  const [wiped, setWiped] = useState(false);
  useEffect(() => {
    if (!resetOpen) return;
    setResetCount(10);
    const t = setInterval(() => setResetCount(c => (c <= 0 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [resetOpen]);
  const toggle = (k: string) => setOpen(o => ({ ...o, [k]: !o[k] }));

  const [leagueName, setLeagueName] = useState("ליגת העל"); const [teamName, setTeamName] = useState("");
  const [homeId, setHomeId] = useState(""); const [awayId, setAwayId] = useState(""); const [startsAt, setStartsAt] = useState("");
  const [tName, setTName] = useState("");

  const load = async () => {
    try {
      setReports(await api("/api/admin/reports"));
      setUsers((await api("/api/admin/users")).users);
      setAudit((await api("/api/admin/audit")).audit);
      setLedger((await api("/api/admin/ledger")).ledger);
      setSports(await api("/api/sports"));
      setGames((await api("/api/admin/games")).games);
      setAiActions((await api("/api/admin/ai-actions")).actions);
    } catch (e: any) { setMsg(e.message + " — הפאנל הזה למנהלים בלבד."); }
  };
  useEffect(() => { load(); }, []);
  if (wiped) return (
    <div className="card">
      <h1>האיפוס הושלם 🗑️</h1>
      <p>הכול נמחק — משתמשים, יתרות, יומני תיעוד והיסטוריה. האתר ריק כמו חדש.</p>
      <p>עכשיו הירשם מחדש עם שם המנהל שלך כדי לחזור להיות מנהל. נתוני ליגת העל יסונכרנו מחדש אוטומטית, והגיבוי היומי ייווצר מחדש.</p>
      <div className="adm-actions"><a className="btn" href="/register">להרשמה מחדש</a></div>
    </div>
  );
  if (!reports) return <div className="card"><h1>פאנל ניהול 👑</h1><p className="error">{msg || "טוען…"}</p></div>;

  const adjust = async (u: any, sign: number) => {
    if (!reason.trim()) return setMsg("⚠️ קודם כתוב סיבה למעלה — היא נשמרת בהיסטוריה.");
    if (!amount || amount <= 0) return setMsg("⚠️ כתוב סכום מטבעות גדול מאפס.");
    if (!confirm(`${sign > 0 ? "להוסיף" : "להסיר"} ${amount.toLocaleString("he-IL")} מטבעות ${sign > 0 ? "ל" : "מ"}${u.username}?\nסיבה: ${reason}`)) return;
    try {
      const d = await api("/api/admin/coins", { userId: u.id, amount: sign * amount, reason, confirm: true, idempotencyKey: idem() });
      setMsg(`✅ בוצע! היתרה החדשה של ${u.username}: ${d.entry.balanceAfter.toLocaleString("he-IL")} מטבעות.`);
      load();
    } catch (e: any) { setMsg("❌ " + e.message); }
  };

  const toggleGame = async (g: any) => {
    try {
      await api("/api/admin/games", { key: g.key, enabled: !g.enabled });
      setMsg(!g.enabled ? `✅ ${gameLabel(g.key)} הופעל — שחקנים יכולים לשחק.` : `⏸️ ${gameLabel(g.key)} הושבת — שחקנים לא יוכלו להיכנס אליו.`);
      load();
    } catch (e: any) { setMsg("❌ " + e.message); }
  };

  const syncNow = async () => {
    setMsg("⏳ מסנכרן את ליגת העל…");
    try {
      const d = await api("/api/admin/sports", { kind: "sync" });
      setMsg(`✅ הסנכרון הושלם: ${d.result.matches ?? 0} משחקים עודכנו, הוכרעו ${d.result.settledPredictions ?? 0} תחזיות.`);
    } catch (e: any) { setMsg("❌ הסנכרון נכשל: " + e.message); }
    load();
  };

  const askAi = async () => {
    if (!prompt.trim()) return;
    setAnswer("⏳ Royal AI חושב…");
    try {
      const d = await api("/api/admin/ai", { prompt });
      setAnswer(d.answer + (d.pendingAction ? "\n\n👇 נוצרה הצעת פעולה — אפשר לאשר או לדחות אותה כאן למטה." : ""));
    } catch (e: any) {
      setAnswer("❌ " + e.message + (e.data?.pendingAction ? "\n\n👇 למרות השגיאה, נוצרה הצעת פעולה — אפשר לאשר או לדחות אותה כאן למטה." : ""));
    }
    load();
  };

  const backupNow = async () => {
    setMsg("⏳ יוצר גיבוי…");
    try {
      const d = await api("/api/admin/backup", { action: "now" });
      setMsg(`✅ נוצר גיבוי חדש (${Math.max(1, Math.round(d.latest.sizeBytes / 1024)).toLocaleString("he-IL")} KB). זה הגיבוי האחרון שיישמר.` +
        (d.warnLarge ? " ⚠️ הגיבוי גדול — מומלץ להוריד אותו למכשיר שלך." : ""));
    } catch (e: any) { setMsg("❌ הגיבוי נכשל: " + e.message); }
    load();
  };

  const githubBackupNow = async () => {
    setMsg("⏳ מגבה ל-GitHub…");
    try {
      await api("/api/admin/backup", { action: "github" });
      setMsg("✅ הגיבוי נשלח ל-GitHub בהצלחה.");
    } catch (e: any) { setMsg("❌ " + e.message); }
    load();
  };

  const downloadBackupFile = async () => {
    const res = await fetch("/api/admin/backup");
    if (!res.ok) throw new Error("הורדת הגיבוי נכשלה — המחיקה בוטלה כדי לא לאבד נתונים.");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `royal-casino-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  const doReset = async (withBackup: boolean) => {
    if (resetCount > 0 || resetBusy) return;
    setResetBusy(true);
    try {
      if (withBackup) await downloadBackupFile();
      await api("/api/admin/wipe", { confirm: "מחק הכל" });
      setResetOpen(false); setWiped(true);
    } catch (e: any) { setMsg("❌ " + e.message); setResetOpen(false); }
    setResetBusy(false);
  };

  const pending = aiActions.filter(a => a.status === "PENDING");
  const shownUsers = users.filter(u => u.username.toLowerCase().includes(userSearch.trim().toLowerCase()));
  const histFilter = (text: string) => !histSearch.trim() || text.toLowerCase().includes(histSearch.trim().toLowerCase());
  const ledgerRows = ledger.map(l => ({ l, text: ledgerSentence(l, l.username) })).filter(r => histFilter(r.text)).slice(0, 30);
  const auditRows = audit.map(a => ({ a, text: auditSentence(a, a.actorName) })).filter(r => histFilter(r.text)).slice(0, 30);
  const balanceOk = reports.balanceTotal === reports.ledgerTotal;

  return (<>
    <h1>פאנל ניהול 👑</h1>
    <p className="adm-hint">כאן מנהלים את האתר: מטבעות, משחקים, כדורגל והיסטוריה. לחץ על כותרת כדי לפתוח או לסגור חלק.</p>
    {msg && <p className="ok adm-msg">{msg}</p>}

    <Section title="דוח מערכת" icon="🩺" open={open.status} onToggle={() => toggle("status")}
      hint="האם הכול מחובר ועובד? ירוק = תקין, אדום = צריך לטפל.">
      <div className="adm-status-grid">
        <StatusCard ok={balanceOk} title="יתרות המטבעות"
          detail={balanceOk
            ? `סך כל היתרות: ${reports.balanceTotal.toLocaleString("he-IL")} מטבעות, ותואם להיסטוריית התנועות.`
            : `סך היתרות ${reports.balanceTotal.toLocaleString("he-IL")} לא תואם להיסטוריה (${reports.ledgerTotal.toLocaleString("he-IL")}).`}
          fix="אל תשנה יתרות ידנית במסד הנתונים. פנה למפתח עם צילום של המסך הזה." />
        <StatusCard ok={!!reports.footballConfigured} title="ליגת העל (כדורגל)"
          detail={reports.footballConfigured
            ? `מחובר${reports.footballSync?.lastSyncAt ? ` · עודכן לאחרונה ${fmtAdminDate(reports.footballSync.lastSyncAt)}` : " · טרם סונכרן"} · בקשות היום ${reports.footballSync?.requestsToday ?? 0} מתוך 1,000`
            : "לא מחובר — המשחקים והטבלה לא יתעדכנו."}
          fix="הדבק מפתח חינמי מ-pitchapi.dev ב-Render בשם מפתח-בשרת, חכה דקה ולחץ «סנכרן עכשיו»." />
        <StatusCard ok={!!reports.aiConfigured} title="Royal AI"
          detail={reports.aiConfigured ? `מחובר ל-${reports.aiProvider} ומוכן לשאלות.` : "לא מחובר — אי אפשר לשאול אותו שאלות."}
          fix="צור מפתח חינמי של Gemini ב-aistudio.google.com/apikey (בלי כרטיס) והדבק ב-Render בשם מפתח-בשרת." />
        <StatusCard ok={!!reports.captchaConfigured} title="הגנת הרשמה (CAPTCHA)"
          detail={reports.captchaConfigured ? "מחובר — הרשמות חדשות מאומתות מול Cloudflare בשרת." : "לא מחובר — ההרשמה פתוחה בלי אימות אנטי-בוט."}
          fix="צור אתר חינמי ב-dash.cloudflare.com ← Turnstile (בלי כרטיס), והדבק ב-Render את TURNSTILE_SITE_KEY ו-מפתח-בשרת." />
        <StatusCard ok={!!reports.telegramConfigured} title="בוט Telegram"
          detail={reports.telegramConfigured ? "מחובר." : "עדיין לא מחובר — השחקנים משחקים באתר בלבד."}
          fix="צור בוט ב-BotFather והדבק את הטוקן ב-Render בשם מפתח-בשרת." />
      </div>
      <p className="adm-hint">
        👥 {reports.users} משתמשים ({reports.admins} מנהלים) · 🎮 {reports.rounds} סיבובי משחק · ⚽ {reports.predictions} תחזיות כדורגל
        {reports.pendingAi > 0 && <> · 🤖 {reports.pendingAi} הצעות Royal AI ממתינות לאישורך למטה</>}
      </p>
      {reports.footballSync?.lastError && <p className="error">שגיאת סנכרון אחרונה: {reports.footballSync.lastError}</p>}
      <div className="adm-actions">
        <button onClick={syncNow}>⚽ סנכרן ליגת העל עכשיו</button>
      </div>
      <p className="adm-hint">המשחקים מתעדכנים לבד כשנכנסים לעמוד הכדורגל. הכפתור כאן רק אם אתה רוצה לעדכן מיד.</p>
      <h3>💾 גיבוי</h3>
      <p className="adm-hint">
        {reports.lastBackup
          ? <>גיבוי אחרון: <b>{fmtAdminDate(reports.lastBackup.createdAt)}</b> (שעון ישראל) · {Math.max(1, Math.round(reports.lastBackup.sizeBytes / 1024)).toLocaleString("he-IL")} KB</>
          : "עדיין אין גיבוי שמור — לחץ «גבה עכשיו»."}
        <br />המערכת מגבה את עצמה אוטומטית כל יום, ותמיד נשמר הגיבוי האחרון בלבד.
        הגיבוי נשמר בתוך אותו מסד נתונים, אז הכי בטוח גם להוריד אותו לטלפון או למחשב שלך.
      </p>
      <div className="adm-actions">
        <button onClick={backupNow}>💾 גבה עכשיו</button>
        <a className="btn ghost" href={apiUrl("/api/admin/backup?latest=1")}>⬇️ הורד את הגיבוי האחרון</a>
        <a className="btn ghost" href={apiUrl("/api/admin/backup")}>⬇️ הורד גיבוי עדכני לרגע זה</a>
      </div>
      <h3>☁️ גיבוי חיצוני ל-GitHub</h3>
      <p className="adm-hint">
        {reports.githubBackup?.configured
          ? <>גיבוי חיצוני ל-GitHub: <b>מחובר ✅</b> ({reports.githubBackup.repo} · {reports.githubBackup.path})
              {reports.githubBackup.lastPushAt
                ? <> · עודכן לאחרונה <b>{fmtAdminDate(reports.githubBackup.lastPushAt)}</b> (שעון ישראל)</>
                : " · עדיין לא נשלח — יישלח אחרי הפעולה הבאה במערכת"}</>
          : <>גיבוי חיצוני ל-GitHub: <b>לא מחובר ❌</b></>}
        <br />כשמחובר, קובץ הגיבוי במאגר הפרטי ב-GitHub מתעדכן לבד אחרי כל פעולה במערכת (עד דקה אחרי הפעולה, לא באותה שנייה).
        ככה גם אם האתר או מסד הנתונים נופלים, יש עותק מלא בחוץ. הגיבוי לא כולל סיסמאות.
        {reports.githubBackup?.lastError && <><br />⚠️ שגיאה אחרונה: {reports.githubBackup.lastError}</>}
      </p>
      {!reports.githubBackup?.configured && (
        <p className="adm-hint">איך מחברים (פעם אחת, חינמי): ב-GitHub ← Settings ← Developer settings ← Fine-grained tokens ←
          צור טוקן רק למאגר royal-casino עם הרשאת Contents: Read and write, והדבק אותו ב-Render בשם מפתח-בשרת (לא בצ׳אט).</p>
      )}
      <div className="adm-actions">
        <button onClick={githubBackupNow} disabled={!reports.githubBackup?.configured}>☁️ גבה ל-GitHub עכשיו</button>
      </div>
    </Section>

    <Section title="משתמשים ומטבעות" icon="🪙" open={open.users} onToggle={() => toggle("users")}
      hint="רק מנהל יכול להוסיף או להסיר מטבעות. אין מטבעות בחינם מהמערכת.">
      <div className="adm-form">
        <label>כמה מטבעות?
          <input type="number" inputMode="numeric" value={amount} onChange={e => setAmount(+e.target.value)} />
        </label>
        <label>סיבה (חובה — נשמרת בהיסטוריה)
          <input value={reason} onChange={e => setReason(e.target.value)} placeholder="למשל: מענק באישור מנהל" />
        </label>
        <label>חיפוש משתמש
          <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="הקלד שם…" />
        </label>
      </div>
      <p className="adm-hint">בחר סכום וסיבה למעלה, ואז לחץ «הוסף» או «הסר» ליד המשתמש.</p>
      <div className="adm-user-list">
        {shownUsers.map(u => (
          <div key={u.id} className="adm-user">
            <div className="adm-user-main">
              <b>{u.username}</b>
              <span className="adm-tag">{u.role === "ADMIN" ? "👑 מנהל" : "שחקן"}</span>
              <span className="adm-tag">{u.telegramId ? "✈️ Telegram מקושר" : "בלי Telegram"}</span>
            </div>
            <div className="adm-user-balance">יתרה: <b>{u.balance.toLocaleString("he-IL")}</b> מטבעות</div>
            <div className="adm-actions">
              <button onClick={() => adjust(u, 1)}>➕ הוסף {amount > 0 ? amount.toLocaleString("he-IL") : ""}</button>
              <button className="ghost" onClick={() => adjust(u, -1)}>➖ הסר {amount > 0 ? amount.toLocaleString("he-IL") : ""}</button>
              <a className="btn ghost" href={`/api/admin/recovery?userId=${u.id}`} target="_blank" rel="noreferrer">📄 היסטוריית המשתמש</a>
            </div>
          </div>
        ))}
        {shownUsers.length === 0 && <p className="adm-hint">לא נמצא משתמש בשם הזה.</p>}
      </div>
    </Section>

    <Section title="משחקים" icon="🎰" open={open.games} onToggle={() => toggle("games")}
      hint="הדלק או כבה משחק. משחק כבוי לא יופיע לשחקנים.">
      <div className="adm-game-list">
        {games.map(g => (
          <div key={g.key} className="adm-game-row">
            <span className="adm-game-name">{gameLabel(g.key)}</span>
            <button type="button" role="switch" aria-checked={g.enabled}
              className={`adm-switch ${g.enabled ? "on" : "off"}`} onClick={() => toggleGame(g)}>
              <span className="adm-switch-knob" />
              <span className="adm-switch-text">{g.enabled ? "מופעל" : "מושבת"}</span>
            </button>
          </div>
        ))}
      </div>
    </Section>

    <Section title="כדורגל — ליגת העל" icon="⚽" open={open.sports} onToggle={() => toggle("sports")}
      hint="המשחקים, הטבלה וההכרעות מתעדכנים אוטומטית מ-PitchAPI. בדרך כלל אין צורך לגעת כאן.">
      <div className="adm-actions">
        <button onClick={syncNow}>⚽ סנכרן עכשיו</button>
      </div>
      <p className="adm-hint">
        ההימורים נפתחים 48 שעות לפני המשחק ונסגרים 10 דקות לפניו. בסיום משחק, המערכת מכריעה לבד את כל השווקים
        (תוצאה, מעל/מתחת שערים, שתי הקבוצות יבקיעו, תוצאה מדויקת ועוד) ומשלמת לזוכים. משחק שבוטל או נדחה — הכסף הווירטואלי חוזר לשחקנים.
      </p>
      <button type="button" className="ghost adm-advanced-btn" onClick={() => toggle("sportsManual")}>
        {open.sportsManual ? "▲ סגור ניהול ידני מתקדם" : "▼ ניהול ידני מתקדם (רק אם משהו חסר)"}
      </button>
      {open.sportsManual && (
        <div className="adm-manual">
          <p className="adm-hint">כאן מוסיפים ידנית ליגה, קבוצה, משחק או שוק הימור, ומכריעים שוק ידנית. השתמש בזה רק אם הסנכרון האוטומטי פספס משהו.</p>
          <h3>הוספה ידנית</h3>
          <div className="adm-form">
            <label>שם ליגה<input value={leagueName} onChange={e => setLeagueName(e.target.value)} /></label>
            <button className="ghost" onClick={async () => { await api("/api/admin/sports", { kind: "league", name: leagueName }); setMsg("✅ הליגה נוספה."); load(); }}>הוסף ליגה</button>
            <label>שם קבוצה<input value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="למשל: מכבי חיפה" /></label>
            <button className="ghost" onClick={async () => { await api("/api/admin/sports", { kind: "team", name: teamName }); setMsg("✅ הקבוצה נוספה."); load(); }}>הוסף קבוצה</button>
            <label>קבוצת בית
              <select value={homeId} onChange={e => setHomeId(e.target.value)}>
                <option value="">בחר קבוצה…</option>
                {sports?.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select></label>
            <label>קבוצת חוץ
              <select value={awayId} onChange={e => setAwayId(e.target.value)}>
                <option value="">בחר קבוצה…</option>
                {sports?.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select></label>
            <label>תאריך ושעת המשחק<input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} /></label>
            <button className="ghost" onClick={async () => {
              if (!homeId || !awayId || !startsAt) return setMsg("⚠️ בחר שתי קבוצות ותאריך.");
              await api("/api/admin/sports", { kind: "match", homeTeamId: homeId, awayTeamId: awayId, startsAt: new Date(startsAt).toISOString() });
              setMsg("✅ המשחק נוסף."); load();
            }}>הוסף משחק</button>
          </div>

          <h3>משחקים ושווקים</h3>
          {(sports?.matches ?? []).slice(0, 20).map((m: any) => (
            <div key={m.id} className="adm-match">
              <b>{m.homeTeam.name} נגד {m.awayTeam.name}</b>
              <span className="adm-hint"> · {fmtAdminDate(m.startsAt)}</span>
              <div className="adm-actions">
                <button className="ghost" onClick={async () => { await api("/api/admin/sports", { kind: "market", matchId: m.id, type: "1X2", selection: "1", odds: 2.0 }); load(); }}>+ הימור: {m.homeTeam.name} מנצחת</button>
                <button className="ghost" onClick={async () => { await api("/api/admin/sports", { kind: "market", matchId: m.id, type: "1X2", selection: "X", odds: 3.2 }); load(); }}>+ הימור: תיקו</button>
                <button className="ghost" onClick={async () => { await api("/api/admin/sports", { kind: "market", matchId: m.id, type: "1X2", selection: "2", odds: 2.8 }); load(); }}>+ הימור: {m.awayTeam.name} מנצחת</button>
              </div>
              {m.markets.map((mk: any) => (
                <div key={mk.id} className="adm-market-row">
                  <span>{marketLabel(mk.type, mk.selection, m.homeTeam.name, m.awayTeam.name)} · יחס {mk.odds} · {MARKET_STATUS_LABELS[mk.status] || mk.status}</span>
                  {mk.status === "OPEN" && (
                    <span className="adm-actions">
                      {["WIN", "LOSE", "VOID"].map(r => (
                        <button key={r} className="ghost" onClick={async () => {
                          if (confirm(`להכריע ידנית את «${marketLabel(mk.type, mk.selection, m.homeTeam.name, m.awayTeam.name)}» כ${SETTLE_LABELS[r]}?\nהשחקנים יקבלו תשלום או החזר מיד.`)) {
                            await api("/api/admin/sports", { kind: "settle", marketId: mk.id, result: r, confirm: true });
                            setMsg("✅ השוק הוכרע."); load();
                          }
                        }}>{SETTLE_LABELS[r]}</button>
                      ))}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
          {(sports?.matches ?? []).length === 0 && <p className="adm-hint">אין משחקים במערכת עדיין — לחץ «סנכרן עכשיו» למעלה.</p>}
        </div>
      )}
    </Section>

    <Section title="Royal AI — עוזר למנהלים" icon="🤖" open={open.ai} onToggle={() => toggle("ai")}
      hint="שאל בעברית על המערכת, או בקש פעולה. פעולה שמשנה מטבעות לא מתבצעת בלי האישור שלך.">
      {!reports.aiConfigured && (
        <p className="error">Royal AI עדיין לא מחובר: צור מפתח חינמי של Gemini ב-aistudio.google.com/apikey (בלי כרטיס אשראי) והדבק ב-Render בשם מפתח-בשרת (לא בצ׳אט), חכה דקה ורענן את הדף.</p>
      )}
      {reports.aiConfigured && <p className="adm-hint">מחובר ל-{reports.aiProvider}.</p>}
      <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={3}
        placeholder="למשל: כמה משתמשים יש? או: תוסיף 200 מטבעות ל-שחקן1" />
      <div className="adm-actions"><button onClick={askAi}>שלח ל-Royal AI</button></div>
      {answer && <pre className="adm-answer">{answer}</pre>}
      {pending.length > 0 && <h3>הצעות שממתינות לאישורך</h3>}
      {pending.map(a => {
        const p = a.payload || {};
        const text = a.type === "coin_adjustment"
          ? `${p.amount >= 0 ? "להוסיף" : "להסיר"} ${Math.abs(p.amount ?? 0).toLocaleString("he-IL")} מטבעות ${p.amount >= 0 ? "ל" : "מ"}${p.username || "משתמש"}`
          : "פעולה שהציע Royal AI";
        return (
          <div key={a.id} className="adm-user">
            <p>🤖 Royal AI מציע: <b>{text}</b></p>
            <div className="adm-actions">
              <button onClick={async () => {
                if (confirm(`לאשר ולבצע: ${text}?`)) {
                  try { await api("/api/admin/ai-actions", { id: a.id, decision: "approve", confirm: true }); setMsg("✅ הפעולה בוצעה."); }
                  catch (e: any) { setMsg("❌ " + e.message); }
                  load();
                }
              }}>✅ אשר ובצע</button>
              <button className="ghost" onClick={async () => { await api("/api/admin/ai-actions", { id: a.id, decision: "reject", confirm: true }); setMsg("ההצעה נדחתה."); load(); }}>❌ דחה</button>
            </div>
          </div>
        );
      })}
    </Section>

    <Section title="טורנירים" icon="🏆" open={open.tournaments} onToggle={() => toggle("tournaments")}
      hint="טורניר הוא טבלת דירוג בלבד — אין פרסים ואין מטבעות מהמערכת.">
      <div className="adm-form">
        <label>שם הטורניר<input value={tName} onChange={e => setTName(e.target.value)} placeholder="למשל: אליפות השבוע" /></label>
        <button onClick={async () => {
          if (!tName.trim()) return setMsg("⚠️ כתוב שם לטורניר.");
          await api("/api/admin/tournaments", { kind: "create", name: tName });
          setMsg("✅ הטורניר נוצר."); setTName("");
        }}>צור טורניר</button>
      </div>
    </Section>

    <Section title="היסטוריית פעולות" icon="🧾" open={open.history} onToggle={() => toggle("history")}
      hint="כל שינוי מטבעות וכל פעולה חשובה, בעברית פשוטה. הכי חדש למעלה.">
      <div className="adm-form">
        <label>חיפוש בהיסטוריה (שם משתמש או מילה)
          <input value={histSearch} onChange={e => setHistSearch(e.target.value)} placeholder="למשל: שחקן1" />
        </label>
      </div>
      <h3>🪙 תנועות מטבעות</h3>
      {ledgerRows.map(({ l, text }) => (
        <div key={l.id} className="adm-hist-row">
          <span>{text}</span>
          {showTech && <small className="adm-tech">מזהה: {l.id} · סוג: {l.type}{l.referenceId ? ` · קשור ל: ${l.referenceId}` : ""}</small>}
        </div>
      ))}
      {ledgerRows.length === 0 && <p className="adm-hint">אין תנועות מטבעות{histSearch ? " שמתאימות לחיפוש" : " עדיין"}.</p>}
      <h3>📋 פעולות במערכת</h3>
      {auditRows.map(({ a, text }) => (
        <div key={a.id} className="adm-hist-row">
          <span>{text}</span>
          {showTech && <small className="adm-tech">קוד: {a.action} · מזהה: {a.id} · חתימה: {String(a.hash).slice(0, 12)}…</small>}
        </div>
      ))}
      {auditRows.length === 0 && <p className="adm-hint">אין פעולות{histSearch ? " שמתאימות לחיפוש" : " עדיין"}.</p>}
      <button type="button" className="ghost" onClick={() => setShowTech(v => !v)}>
        {showTech ? "הסתר פרטים טכניים" : "הצג פרטים טכניים (מזהים וחתימות)"}
      </button>
    </Section>

    <Section title="איפוס כללי" icon="⚠️" open={open.danger} onToggle={() => toggle("danger")}
      hint="מוחק את הכול ומחזיר את האתר למצב חדש וריק. רק אם אתה בטוח.">
      <div className="adm-danger">
        <p>איפוס כללי מוחק <b>הכול</b>: כל המשתמשים, היתרות, יומני התיעוד, היסטוריית המשחקים, תחזיות הכדורגל, החדרים והחברים — וגם את הגיבוי היומי השמור במערכת.</p>
        <p>אי אפשר לשחזר אחרי המחיקה, אלא אם הורדת קובץ גיבוי למכשיר שלך לפני כן. אחרי האיפוס תירשם מחדש כמנהל, ליגת העל תסונכרן מחדש לבד והגיבוי היומי ייווצר מחדש.</p>
        <button type="button" className="adm-danger-btn" onClick={() => setResetOpen(true)}>⚠️ איפוס כללי — מחיקת הכול</button>
      </div>
    </Section>

    {resetOpen && (
      <div className="adm-modal-backdrop" role="alertdialog" aria-modal="true" aria-label="אזהרת איפוס כללי">
        <div className="adm-modal">
          <h2>⚠️ אזהרה — איפוס כללי</h2>
          <p>אתה עומד למחוק <b>את כל הנתונים</b>: משתמשים, יתרות מטבעות, יומני תיעוד, היסטוריית משחקים, תחזיות כדורגל, חדרים וחברים, וגם את הגיבוי היומי השמור במערכת.</p>
          <p><b>אי אפשר לשחזר</b> אחרי המחיקה — אלא אם יש לך קובץ גיבוי שהורדת למכשיר שלך. האתר יחזור להיות ריק כמו ביום הראשון, ותצטרך להירשם מחדש כמנהל.</p>
          {resetCount > 0
            ? <p className="adm-reset-timer">קרא בעיון… כפתורי המחיקה ייפתחו בעוד <b>{resetCount}</b> שניות</p>
            : <p className="adm-reset-timer">עכשיו אפשר לבחור. אם אתה לא בטוח — לחץ «בטל».</p>}
          <div className="adm-reset-actions">
            <button type="button" className="adm-danger-btn" disabled={resetCount > 0 || resetBusy}
              onClick={() => doReset(false)}>
              🗑️ מחק הכל{resetCount > 0 ? ` (${resetCount})` : ""}
            </button>
            <button type="button" disabled={resetCount > 0 || resetBusy}
              onClick={() => doReset(true)}>
              💾 גבה ומחק הכל{resetCount > 0 ? ` (${resetCount})` : ""}
            </button>
            <button type="button" className="ghost" disabled={resetBusy}
              onClick={() => setResetOpen(false)}>בטל</button>
          </div>
          {resetBusy && <p className="adm-hint">מבצע… אל תסגור את הדף.</p>}
        </div>
      </div>
    )}
  </>);
}
