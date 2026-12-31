"use client";
import Link from "next/link";
import { HELP, HelpTopic } from "@/components/help";

function Section({ topic, open = false }: { topic: HelpTopic; open?: boolean }) {
  return (
    <details className="panel" open={open} style={{ margin: "10px 0" }}>
      <summary style={{ fontWeight: 900, fontSize: 18, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>
        {topic.icon} {topic.title}
      </summary>
      <p style={{ lineHeight: 1.65 }}><b style={{ color: "var(--gold2)" }}>המטרה:</b> {topic.goal}</p>
      <ol style={{ paddingInlineStart: 22, lineHeight: 1.75, color: "#efe6cf" }}>
        {topic.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      {topic.payouts && (
        <div style={{ display: "grid", gap: 8 }}>
          {topic.payouts.map((p, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between", gap: 8, padding: "9px 12px",
              borderRadius: 12, border: "1px solid rgba(212,175,55,.35)", fontWeight: 700,
              background: "linear-gradient(180deg, rgba(255,243,196,.08), rgba(0,0,0,.3))",
            }}>
              <span>{p.label}</span>
              <span className="num" style={{ color: "var(--gold3)", fontWeight: 900, whiteSpace: "nowrap" }}>{p.value}</span>
            </div>
          ))}
        </div>
      )}
      {topic.example && <p style={{ lineHeight: 1.65 }}>💡 <b>דוגמה:</b> {topic.example}</p>}
      {topic.note && <p className="muted" style={{ lineHeight: 1.6 }}>{topic.note}</p>}
    </details>
  );
}

const GENERAL: HelpTopic[] = [
  {
    icon: "👋", title: "התחלה — הרשמה והתחברות",
    goal: "לפתוח חשבון אחד שמשמש גם באתר וגם בבוט הטלגרם.",
    steps: [
      "לחץ «הרשמה»: שם לתצוגה, שם משתמש באנגלית (ייחודי), וסיסמה של 6 תווים ומעלה. יש אימות «אני לא רובוט» קצר.",
      "החשבון מתחיל עם 0 מטבעות — אין בונוס הרשמה.",
      "ההתחברות נשמרת 7 ימים במכשיר, גם אחרי סגירת הדפדפן או כיבוי הטלפון.",
      "שכחת סיסמה או רוצה להחליף? בפרופיל אפשר להחליף סיסמה (צריך את הנוכחית).",
    ],
  },
  {
    icon: "🪙", title: "מטבעות — מאיפה מקבלים",
    goal: "להבין את כלכלת המשחק: מטבעות וירטואליים בלבד, בלי כסף אמיתי.",
    steps: [
      "אי אפשר לקנות מטבעות באתר ואי אפשר לפדות אותם. אין להם ערך כספי ואין פרסים.",
      "מטבעות מקבלים רק ממנהל: בארנק בוחרים כמות ולוחצים «בקשת הוספת מטבעות» — נפתח צ׳אט טלגרם מוכן למנהל, רק לוחצים שלח.",
      "המנהל מוסיף/מסיר ידנית, וכל שינוי נרשם ביומן עם סיבה ויתרה לפני/אחרי.",
      "זכיות מהמשחקים ומהימורי הכדורגל נכנסות ליתרה אוטומטית. אין משימות, בונוסים או פרסים אוטומטיים.",
    ],
  },
  {
    icon: "🤖", title: "בוט הטלגרם",
    goal: "לשחק ולבדוק יתרה גם מתוך טלגרם, באותו חשבון.",
    steps: [
      "בפרופיל באתר מקבלים קוד קישור חד־פעמי.",
      "בבוט שולחים את הקוד עם הפקודה /link — החשבון מתקשר בבטחה.",
      "בבוט: /balance יתרה, /history היסטוריה, ומשחקים מהירים (קוביות, רולטה, קרראש).",
      "אותה יתרה בדיוק כמו באתר — זכייה בבוט מופיעה באתר ולהפך.",
    ],
  },
  {
    icon: "📜", title: "כללים חשובים",
    goal: "משחק הוגן ובטוח לכולם.",
    steps: [
      "כל התוצאות נקבעות בשרת בהגרלה מאובטחת — אי אפשר לשנות יתרה מהדפדפן.",
      "הימור נבדק מול היתרה לפני שהוא מתקבל; אי אפשר להמר ביותר ממה שיש.",
      "לחיצה כפולה לא תחייב פעמיים — המערכת מגנה מפני כפילויות.",
      "כל פעולת מטבעות נרשמת ביומן קבוע שאי אפשר לערוך.",
      "שחקו בכיף ובמידה — אלה מטבעות וירטואליים, בלי כסף אמיתי.",
    ],
  },
];

export default function HelpPage() {
  return (
    <div>
      <h1>❓ הסברים — איך הכול עובד</h1>
      <p className="muted" style={{ lineHeight: 1.65 }}>
        כל ההסברים במקום אחד, בקצרה. בכל משחק יש גם כפתור «❓ הסבר» למעלה שפותח את ההסבר של אותו משחק.
        מטבעות וירטואליים בלבד, ללא ערך כספי.
      </p>
      {GENERAL.map((t, i) => <Section key={t.title} topic={t} open={i === 0} />)}
      <h2 style={{ marginTop: 22 }}>🎰 המשחקים</h2>
      {["roulette", "blackjack", "crash", "plinko", "mines", "slots", "dice", "wheel", "poker"].map(k => (
        <Section key={k} topic={HELP[k]} />
      ))}
      <h2 style={{ marginTop: 22 }}>⚽ כדורגל, חברים וארנק</h2>
      {["sports", "rooms", "wallet"].map(k => <Section key={k} topic={HELP[k]} />)}
      <p style={{ textAlign: "center", marginTop: 20 }}>
        <Link className="btn" href="/games" style={{ minHeight: 48 }}>🎰 ללובי המשחקים</Link>
      </p>
    </div>
  );
}
