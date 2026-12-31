// Plain-Hebrew labels for the admin panel. Pure functions, unit-tested.

export const GAME_LABELS: Record<string, { name: string; emoji: string }> = {
  roulette: { name: "רולטה", emoji: "🎡" },
  blackjack: { name: "בלאק ג׳ק", emoji: "🃏" },
  crash: { name: "קריסה (Crash)", emoji: "🚀" },
  slots: { name: "מכונת מזל", emoji: "🎰" },
  plinko: { name: "פלינקו", emoji: "🔻" },
  mines: { name: "מוקשים", emoji: "💣" },
  dice: { name: "קוביות", emoji: "🎲" },
  wheel: { name: "גלגל המזל", emoji: "🎡" },
  poker: { name: "פוקר", emoji: "♠️" },
};

export function gameLabel(key: string): string {
  const g = GAME_LABELS[key];
  return g ? `${g.emoji} ${g.name}` : key;
}

const AUDIT_LABELS: Record<string, string> = {
  "auth.register": "משתמש חדש נרשם",
  "auth.login": "התחברות לאתר",
  "auth.change_password": "החלפת סיסמה",
  "telegram.link": "חיבור חשבון Telegram",
  "admin.game_config": "המנהל שינה הגדרות משחק",
  "admin.backup.export": "המנהל הוריד גיבוי",
  "admin.tournament.settle": "המנהל סגר טורניר",
  "ai.chat": "שיחה עם Royal AI",
  "ai.action.proposed": "Royal AI הציע פעולה לאישור",
  "ai.action.executed": "המנהל אישר וביצע פעולת Royal AI",
  "ai.action.rejected": "המנהל דחה הצעת Royal AI",
  "prediction.place": "הונחה תחזית כדורגל",
  "sports.football_sync": "סנכרון ליגת העל",
  "game.crash.start": "התחיל סיבוב Crash",
  "game.crash.cashout": "משיכה מ-Crash",
  "game.crash.crashed": "סיבוב Crash התרסק",
  "game.poker.start": "התחיל משחק פוקר",
  "game.poker.cashout": "יציאה מפוקר עם מטבעות",
  "wallet.admin_adjustment": "המנהל שינה יתרת מטבעות",
  "wallet.ai_approved_adjustment": "שינוי יתרה באישור Royal AI",
  "wallet.game_bet": "הימור במשחק",
  "wallet.game_payout": "זכייה במשחק",
  "wallet.prediction_stake": "הימור על משחק כדורגל",
  "wallet.prediction_payout": "זכייה בתחזית כדורגל",
  "wallet.prediction_refund": "החזר על תחזית כדורגל",
};

export function auditActionLabel(action: string): string {
  if (AUDIT_LABELS[action]) return AUDIT_LABELS[action];
  if (action.startsWith("wallet.")) return "שינוי יתרת מטבעות";
  return "פעולת מערכת";
}

export function fmtAdminDate(iso: string | Date): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export type LedgerLike = {
  type: string; amount: number; balanceBefore: number; balanceAfter: number;
  reason?: string | null; createdAt: string | Date;
};

/** One human sentence, e.g. "31.12 11:46 · המנהל הוסיף 500 מטבעות ל-שחקן1 · יתרה 862 ← 1,362" */
export function ledgerSentence(l: LedgerLike, username?: string | null): string {
  const who = username || "משתמש";
  const n = Math.abs(l.amount).toLocaleString("he-IL");
  let what: string;
  switch (l.type) {
    case "admin_adjustment":
      what = l.amount >= 0 ? `המנהל הוסיף ${n} מטבעות ל-${who}` : `המנהל הסיר ${n} מטבעות מ-${who}`;
      break;
    case "ai_approved_adjustment":
      what = l.amount >= 0 ? `המנהל אישר הוספת ${n} מטבעות ל-${who} (Royal AI)` : `המנהל אישר הסרת ${n} מטבעות מ-${who} (Royal AI)`;
      break;
    case "game_bet": what = `הימור במשחק של ${who} −${n}`; break;
    case "game_payout": what = `זכייה במשחק של ${who} +${n}`; break;
    case "prediction_stake": what = `הימור כדורגל של ${who} −${n}`; break;
    case "prediction_payout": what = `זכייה בתחזית כדורגל של ${who} +${n}`; break;
    case "prediction_refund": what = `החזר תחזית כדורגל ל-${who} +${n}`; break;
    default:
      what = l.amount >= 0 ? `נוספו ${n} מטבעות ל-${who}` : `הוסרו ${n} מטבעות מ-${who}`;
  }
  const reason = l.reason ? ` · סיבה: ${l.reason}` : "";
  return `${fmtAdminDate(l.createdAt)} · ${what}${reason} · יתרה ${l.balanceBefore.toLocaleString("he-IL")} ← ${l.balanceAfter.toLocaleString("he-IL")}`;
}

export function auditSentence(a: { action: string; createdAt: string | Date; actorType?: string }, actorName?: string | null): string {
  const who = actorName ? ` · ${actorName}` : a.actorType === "AI" ? " · Royal AI" : "";
  return `${fmtAdminDate(a.createdAt)} · ${auditActionLabel(a.action)}${who}`;
}

/** Friendly Hebrew message for an AI provider HTTP failure. */
export function aiErrorMessage(status: number, provider: "gemini" | "openrouter" = "openrouter"): string {
  if (provider === "gemini") {
    if (status === 400 || status === 401 || status === 403)
      return "המפתח של Gemini לא תקין — צור מפתח חינמי חדש ב-aistudio.google.com/apikey (בלי כרטיס אשראי), העתק אותו במלואו והדבק ב-Render בשם מפתח-בשרת, בלי רווחים. חכה דקה ונסה שוב.";
    if (status === 429)
      return "הגעת למכסה החינמית של Gemini כרגע — חכה דקה ונסה שוב. זה חינמי, שום דבר לא חויב.";
    if (status === 0)
      return "אין חיבור ל-Gemini כרגע — נסה שוב בעוד כמה דקות.";
    if (status >= 500)
      return "השירות של Gemini לא זמין כרגע — נסה שוב בעוד כמה דקות. שום דבר לא השתנה במערכת.";
    return "Royal AI לא הצליח לענות כרגע — נסה שוב. אם זה חוזר, בדוק את המפתח ב-Render בשם מפתח-בשרת.";
  }
  if (status === 401 || status === 403)
    return "המפתח של OpenRouter לא תקין (מפתח-בשרת ב-Render). חלופה חינמית בלי כרטיס: צור מפתח Gemini ב-aistudio.google.com/apikey והדבק ב-Render בשם מפתח-בשרת — המערכת תעבור אליו לבד.";
  if (status === 402)
    return "אין יתרה בחשבון ה-OpenRouter. חלופה חינמית בלי כרטיס: מפתח Gemini מ-aistudio.google.com/apikey, ב-Render בשם מפתח-בשרת.";
  if (status === 429)
    return "יותר מדי בקשות ל-Royal AI כרגע (המכסה החינמית) — חכה דקה ונסה שוב.";
  if (status === 0)
    return "אין חיבור ל-OpenRouter כרגע — נסה שוב בעוד כמה דקות.";
  if (status >= 500)
    return "השירות של OpenRouter לא זמין כרגע — נסה שוב בעוד כמה דקות. שום דבר לא השתנה במערכת.";
  return "Royal AI לא הצליח לענות כרגע — נסה שוב. אם זה חוזר, בדוק את המפתח ב-Render בשם מפתח-בשרת.";
}

const MARKET_LABELS: Record<string, string> = {
  "1X2": "תוצאת משחק", OVER_UNDER: "סך שערים", BTTS: "שתי הקבוצות יבקיעו",
  DOUBLE_CHANCE: "סיכוי כפול", EXACT_SCORE: "תוצאה מדויקת",
};
export function marketLabel(type: string, selection: string, home?: string, away?: string): string {
  const base = MARKET_LABELS[type] || type;
  let sel = selection;
  if (type === "1X2") sel = selection === "1" ? (home || "בית") : selection === "2" ? (away || "חוץ") : "תיקו";
  else if (selection === "OVER_2.5" || selection === "OVER") sel = "מעל 2.5 שערים";
  else if (selection === "UNDER_2.5" || selection === "UNDER") sel = "מתחת 2.5 שערים";
  else if (type === "EXACT_SCORE") sel = selection.replace("-", "–");
  else if (selection === "YES") sel = "כן";
  else if (selection === "NO") sel = "לא";
  else if (selection === "1X") sel = `${home || "בית"} או תיקו`;
  else if (selection === "X2") sel = `תיקו או ${away || "חוץ"}`;
  else if (selection === "12") sel = `${home || "בית"} או ${away || "חוץ"}`;
  return `${base}: ${sel}`;
}

export const MARKET_STATUS_LABELS: Record<string, string> = {
  OPEN: "פתוח להימורים", CLOSED: "נסגר", SETTLED: "הוכרע", VOID: "בוטל והוחזר",
};
export const SETTLE_LABELS: Record<string, string> = {
  WIN: "✅ זכה", LOSE: "❌ הפסיד", VOID: "↩️ בטל והחזר",
};
