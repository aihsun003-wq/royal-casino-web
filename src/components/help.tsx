"use client";
/**
 * Help / explanations system: a "❓ הסבר" button + modal per screen,
 * and the shared content for the /help page.
 * Payout numbers MUST mirror server rules (src/lib/games.ts, gameService,
 * football.ts). Virtual coins only — no prizes, no cash value.
 */
import { useEffect, useState } from "react";

export interface HelpTopic {
  icon: string;
  title: string;
  goal: string;
  steps: string[];
  payouts?: { label: string; value: string }[];
  example?: string;
  note?: string;
}

export const HELP: Record<string, HelpTopic> = {
  roulette: {
    icon: "🎡", title: "רולטה אירופית",
    goal: "לנחש איפה ינחת הכדור על הגלגל (מספרים 0–36, אפס אחד ירוק).",
    steps: [
      "בחר צ׳יפ (10 עד 5,000) ולחץ על הלוח כדי להניח הימור. אפשר כמה הימורים באותו סיבוב.",
      "לחץ על מספר = הימור על מספר אחד. לחץ על הגבול בין מספרים = הימור משותף (זוג/שלישייה/רביעייה/שישייה).",
      "אפשר גם להמר על אדום/שחור, זוגי/אי־זוגי, נמוך (1–18)/גבוה (19–36), תריסר או טור.",
      "לחץ «סובב» — הכדור נוחת, וכל הימור שפגע משלם לפי הטבלה.",
    ],
    payouts: [
      { label: "מספר אחד מדויק", value: "35:1 (×36)" },
      { label: "זוג מספרים (Split)", value: "17:1 (×18)" },
      { label: "שלישייה (Street)", value: "11:1 (×12)" },
      { label: "רביעייה (Corner)", value: "8:1 (×9)" },
      { label: "שישייה (Six-line)", value: "5:1 (×6)" },
      { label: "תריסר / טור (12 מספרים)", value: "2:1 (×3)" },
      { label: "אדום/שחור, זוגי/אי־זוגי, נמוך/גבוה", value: "1:1 (×2)" },
    ],
    example: "הימרת 100 על המספר 7 והכדור נחת על 7? תקבל 3,600 מטבעות (ההימור + 3,500 רווח).",
    note: "היחס הוא רווח נקי; בסוגריים הסכום הכולל שחוזר כולל ההימור. האפס הירוק מפסיד את כל הימורי הצבע/זוגי/תריסר.",
  },
  blackjack: {
    icon: "🃏", title: "בלאק ג׳ק",
    goal: "להתקרב ל־21 יותר מהדילר, בלי לעבור 21.",
    steps: [
      "בחר הימור ולחץ «חלק קלפים» — אתה מקבל שני קלפים גלויים, לדילר אחד גלוי ואחד נסתר.",
      "«קח קלף» מוסיף קלף. «עמוד» מסיים את התור והדילר חושף ומשחק.",
      "אס שווה 11 או 1 (מה שטוב לך). J/Q/K שווים 10.",
      "הדילר חייב לקחת קלפים עד 17 ועומד על 17 ומעלה. עברת 21 — הפסדת מיד.",
    ],
    payouts: [
      { label: "בלאק ג׳ק ביד הראשונה (21 ב־2 קלפים)", value: "×2.5" },
      { label: "ניצחון על הדילר", value: "×2" },
      { label: "תיקו", value: "×1 — ההימור חוזר" },
      { label: "עברת 21 / הדילר ניצח", value: "×0" },
    ],
    example: "הימרת 100 וקיבלת אס + מלך? בלאק ג׳ק! תקבל 250 מטבעות.",
    note: "אין הכפלה, פיצול או ביטוח במשחק זה. התשלומים כוללים את ההימור.",
  },
  crash: {
    icon: "🚀", title: "קרראש חי",
    goal: "לצאת בזמן לפני שהטיל מתפוצץ — ככל שמחכים יותר, המכפיל גדול יותר.",
    steps: [
      "בחר הימור ולחץ «שגר!» — המכפיל מתחיל ב־×1.00 ועולה בזמן אמת.",
      "לחץ «צא עכשיו» בכל רגע כדי לקחת את ההימור × המכפיל הנוכחי.",
      "אם הטיל התפוצץ לפני שיצאת — ההימור הלך.",
      "נקודת הפיצוץ נקבעת בשרת מראש ואף אחד לא יודע אותה. המקסימום ×1,000.",
    ],
    payouts: [
      { label: "יצאת ב־×2.00", value: "הימור ×2" },
      { label: "יצאת ב־×10.00", value: "הימור ×10" },
      { label: "התפוצץ לפני שיצאת", value: "×0" },
    ],
    example: "הימרת 100, יצאת ב־×2.50? תקבל 250 מטבעות. חיכית והתפוצץ ב־×2.40? הפסדת את ה־100.",
  },
  plinko: {
    icon: "🔴", title: "פלינקו",
    goal: "להפיל כדור בין הפינים ולקוות שייפול לתא עם מכפיל גבוה בקצוות.",
    steps: [
      "בחר הימור ולחץ «הפל כדור».",
      "הכדור מקפץ בין הפינים ונוחת באחד מ־9 תאים בתחתית.",
      "הקצוות משלמים הכי הרבה, האמצע הכי מעט.",
    ],
    payouts: [
      { label: "תאי קצה (שני הצדדים)", value: "×10" },
      { label: "ליד הקצה", value: "×3" },
      { label: "אמצע־צד", value: "×1.5" },
      { label: "קרוב לאמצע", value: "×0.5" },
      { label: "אמצע בדיוק", value: "×0.3" },
    ],
    example: "הימרת 100 והכדור נחת בקצה? תקבל 1,000. נחת באמצע? תקבל 30.",
  },
  mines: {
    icon: "💣", title: "מוקשים",
    goal: "לחשוף משבצות בטוחות בלוח 5×5 בלי לדרוך על מוקש — כל משבצת בטוחה מעלה את המכפיל.",
    steps: [
      "בחר הימור וכמה מוקשים בלוח (יותר מוקשים = מכפיל עולה מהר יותר, אבל מסוכן יותר).",
      "לחץ על משבצות כדי לחשוף אותן אחת־אחת.",
      "בכל רגע אפשר ללחוץ «קח את הזכייה» ולצאת עם ההימור × המכפיל שנצבר.",
      "דרכת על מוקש — ההימור הלך.",
    ],
    payouts: [
      { label: "כל משבצת בטוחה", value: "המכפיל עולה" },
      { label: "יצאת בזמן", value: "הימור × המכפיל" },
      { label: "מוקש", value: "×0" },
    ],
    example: "הימרת 100 עם 3 מוקשים וחשפת 5 משבצות בטוחות? המכפיל בערך ×1.9 — יציאה נותנת כ־190 מטבעות.",
  },
  slots: {
    icon: "🎰", title: "מכונת מזל",
    goal: "לסובב 3 גלילים ולקבל סמלים זהים.",
    steps: [
      "בחר הימור ולחץ «סובב».",
      "שלושה סמלים זהים = זכייה גדולה לפי הסמל. שניים זהים = ×2.",
    ],
    payouts: [
      { label: "7️⃣ 7️⃣ 7️⃣", value: "×250" },
      { label: "💎💎💎", value: "×100" },
      { label: "⭐⭐⭐", value: "×50" },
      { label: "🔔🔔🔔", value: "×25" },
      { label: "🍋🍋🍋", value: "×15" },
      { label: "🍒🍒🍒", value: "×10" },
      { label: "שני סמלים זהים", value: "×2" },
    ],
    example: "הימרת 100 ויצא 💎💎💎? תקבל 10,000 מטבעות.",
  },
  dice: {
    icon: "🎲", title: "קוביות",
    goal: "לבחור מספר יעד (2–98) ולקוות שההגרלה (1–100) תהיה שווה לו או גבוהה ממנו.",
    steps: [
      "גרור את המחוון למספר היעד — יעד גבוה = סיכוי קטן אבל תשלום גדול.",
      "בחר הימור ולחץ «הטל».",
      "המכפיל מוצג מראש: 97 חלקי הסיכוי באחוזים.",
    ],
    payouts: [
      { label: "יעד 50 (סיכוי ~51%)", value: "×1.90" },
      { label: "יעד 75 (סיכוי ~26%)", value: "×3.73" },
      { label: "יעד 90 (סיכוי ~11%)", value: "×8.81" },
      { label: "מתחת ליעד", value: "×0" },
    ],
    example: "יעד 75, הימור 100, יצא 82? תקבל 373 מטבעות.",
  },
  wheel: {
    icon: "🎯", title: "גלגל מזל",
    goal: "לסובב את הגלגל ולנחות על משבצת עם מכפיל.",
    steps: [
      "בחר הימור ולחץ «סובב».",
      "הגלגל נעצר על אחת מ־10 משבצות — המכפיל שעליה הוא התשלום.",
    ],
    payouts: [
      { label: "×10 (משבצת אחת)", value: "×10" },
      { label: "×5 (משבצת אחת)", value: "×5" },
      { label: "×3 (משבצת אחת)", value: "×3" },
      { label: "×2 (שלוש משבצות)", value: "×2" },
      { label: "×0 (ארבע משבצות)", value: "×0" },
    ],
    example: "הימרת 100 והגלגל עצר על ×5? תקבל 500 מטבעות.",
  },
  poker: {
    icon: "♠️", title: "פוקר מול בוטים",
    goal: "לבנות את יד 5 הקלפים החזקה ביותר ולקחת את הקופה — מול 3 בוטים של המחשב (מסומנים «בוט»).",
    steps: [
      "בחר סוג (טקסס הולדם / אומהה) וסכום כניסה לשולחן — הוא הופך לערימת הצ׳יפים שלך. הבליינדים הם 1% ו־2% מהכניסה (כניסה 1,000 = בליינדים 10/20).",
      "כל יד: קלפים ביד, ואז פלופ (3 קלפים), טרן וריבר — עם סבב הימורים אחרי כל שלב.",
      "אפשר להתקפל (לוותר), צ׳ק (לעבור בלי הימור), להשוות, להעלות, או אול־אין.",
      "טקסס הולדם: 2 קלפים ביד, היד הטובה מ־5 מתוך 7. אומהה: 4 קלפים ביד, חייבים בדיוק 2 מהיד + 3 מהלוח.",
      "בין ידיים אפשר למשוך את הערימה חזרה ליתרה, או לטעון עוד צ׳יפים.",
    ],
    payouts: [
      { label: "ניצחון ביד", value: "כל הקופה" },
      { label: "תיקו", value: "הקופה מתחלקת שווה" },
      { label: "אול־אין עם ערימה קטנה", value: "קופות צד הוגנות" },
    ],
    example: "דירוג ידיים מהחזק לחלש: רויאל פלאש, סטרייט פלאש, רביעייה, פול האוס, פלאש, סטרייט, שלישייה, שני זוגות, זוג, קלף גבוה.",
    note: "הבוטים מחדשים ערימה כשהם נגמרים. הצ׳יפים וירטואליים בלבד.",
  },
  sports: {
    icon: "⚽", title: "הימורי כדורגל — ליגת העל",
    goal: "לחזות תוצאות משחקים בליגת העל ולקבל את ההימור × היחס אם צדקת.",
    steps: [
      "ההימורים נפתחים 48 שעות לפני שריקת הפתיחה ונסגרים 10 דקות לפניה. הספירה לאחור מוצגת על כל משחק.",
      "בחר משחק, לחץ על בחירה (למשל ניצחון בית) — היא נכנסת לתלוש ההימור.",
      "הכנס סכום ואשר. היחס נשמר כמו שהיה ברגע ההימור.",
      "בסיום המשחק ההכרעה אוטומטית: זכייה נכנסת ליתרה, משחק שבוטל/נדחה מחזיר את ההימור.",
    ],
    payouts: [
      { label: "תוצאת משחק (1 / X / 2)", value: "×2.6 / ×3.1 / ×2.6" },
      { label: "מעל/מתחת 2.5 שערים", value: "×1.9" },
      { label: "שתי הקבוצות יבקיעו כן/לא", value: "×1.85" },
      { label: "סיכוי כפול (1X / 12 / X2)", value: "×1.32 / ×1.24 / ×1.32" },
      { label: "תוצאה מדויקת", value: "×6 עד ×16" },
    ],
    example: "הימרת 100 על ניצחון מכבי חיפה ביחס 2.6 והיא ניצחה? תקבל 260 מטבעות.",
    note: "היחסים יכולים להשתנות לפני ההימור — מה שקובע הוא היחס שנשמר בתלוש שלך.",
  },
  rooms: {
    icon: "👥", title: "חדרים וחברים",
    goal: "לשחק ולדבר עם חברים, כל אחד מהטלפון שלו.",
    steps: [
      "פתח חדר פרטי וקבל קוד הזמנה — שלח אותו לחבר, והוא נכנס עם הקוד.",
      "בחדר יש צ׳אט, רואים מי מחובר, ומשחק דו־קרב קוביות מסונכרן בין הטלפונים.",
      "בעמוד «חברים» אפשר לחפש שחקנים, לשלוח בקשת חברות, לאשר או לחסום.",
    ],
    note: "פוקר נגד חברים באותו שולחן יגיע בהמשך — כרגע פוקר הוא מול בוטים.",
  },
  wallet: {
    icon: "👛", title: "ארנק ומטבעות",
    goal: "כאן רואים את היתרה ואת כל ההיסטוריה שלך.",
    steps: [
      "המטבעות וירטואליים בלבד, בלי ערך כספי. אי אפשר לקנות או לפדות אותם באתר.",
      "לקבלת מטבעות פנה למנהל בפרטי בטלגרם — כפתורי «בקשת הוספת/הסרת מטבעות» פותחים צ׳אט מוכן עם הסכום שבחרת.",
      "רק מנהל יכול להוסיף או להסיר מטבעות, וכל שינוי נרשם ביומן עם יתרה לפני/אחרי.",
      "זכיות ממשחקים והימורי כדורגל נכנסות ליתרה אוטומטית.",
    ],
    note: "היתרה תמיד מוצגת למעלה במסך, בכל עמוד.",
  },
};

export function HelpModal({ topic, onClose }: { topic: HelpTopic; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`הסבר — ${topic.title}`}
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 200, display: "flex",
        alignItems: "flex-end", justifyContent: "center",
        background: "rgba(0,0,0,.72)", backdropFilter: "blur(3px)",
      }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "min(560px,100%)", maxHeight: "88dvh", overflowY: "auto",
        borderRadius: "24px 24px 0 0", padding: "20px 18px calc(20px + env(safe-area-inset-bottom))",
        border: "1px solid rgba(212,175,55,.45)", borderBottom: "none",
        background: "radial-gradient(520px 200px at 50% -60px, rgba(245,215,110,.16), transparent 65%), linear-gradient(180deg,#241c10,#14100a)",
        boxShadow: "0 -18px 50px rgba(0,0,0,.7)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>{topic.icon} איך משחקים — {topic.title}</h2>
          <button type="button" className="ghost" aria-label="סגור הסבר" onClick={onClose}
            style={{ minWidth: 44, minHeight: 44, fontSize: 18, flexShrink: 0 }}>✕</button>
        </div>
        <p style={{ fontSize: 17, lineHeight: 1.6, margin: "10px 0" }}><b style={{ color: "var(--gold2)" }}>המטרה:</b> {topic.goal}</p>
        <ol style={{ margin: "0 0 12px", paddingInlineStart: 22, lineHeight: 1.75, color: "#efe6cf" }}>
          {topic.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
        {topic.payouts && (
          <>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "var(--gold2)" }}>🏆 כמה מקבלים (מטבעות וירטואליים)</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {topic.payouts.map((p, i) => (
                <div key={i} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
                  padding: "10px 12px", borderRadius: 12,
                  background: "linear-gradient(180deg, rgba(255,243,196,.10), rgba(0,0,0,.35))",
                  border: "1px solid rgba(212,175,55,.35)", fontWeight: 700,
                }}>
                  <span>{p.label}</span>
                  <span className="num" style={{ color: "var(--gold3)", fontWeight: 900, whiteSpace: "nowrap" }}>{p.value}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {topic.example && <p style={{ margin: "12px 0 0", lineHeight: 1.65 }}>💡 <b>דוגמה:</b> {topic.example}</p>}
        {topic.note && <p className="muted" style={{ margin: "10px 0 0", lineHeight: 1.6 }}>{topic.note}</p>}
        <button type="button" className="big" onClick={onClose} style={{ marginTop: 16, width: "100%" }}>הבנתי, בוא נשחק 🎰</button>
      </div>
    </div>
  );
}

/** "❓ הסבר" button that opens the help modal for a topic key. */
export function HelpButton({ topicKey, label = "❓ הסבר" }: { topicKey: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const topic = HELP[topicKey];
  if (!topic) return null;
  return (
    <>
      <button type="button" className="ghost" aria-label={`הסבר — ${topic.title}`}
        onClick={() => setOpen(true)}
        style={{ minHeight: 44, fontWeight: 800, color: "var(--gold2)", borderColor: "rgba(212,175,55,.5)" }}>
        {label}
      </button>
      {open && <HelpModal topic={topic} onClose={() => setOpen(false)} />}
    </>
  );
}
