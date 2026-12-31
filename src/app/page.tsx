import Link from "next/link";
import { Lobby } from "@/components/lobby";
export default function Home() {
  return (<>
    <section className="hero">
      <div className="crown">👑</div>
      <h1>ROYAL CASINO</h1>
      <p>הקזינו הווירטואלי בעברית — שחור וזהב, אתר ובוט Telegram על אותו חשבון ואותה יתרה.
        כל תוצאה מחושבת בשרת ומתועדת במלואה.</p>
      <div className="cta">
        <Link className="btn big" href="/games/roulette" style={{ width: "auto" }}>🎡 שחק רולטה</Link>
        <Link className="btn ghost" href="/sports">⚽ ספורט ותחזיות</Link>
      </div>
    </section>
    <h2 className="section-title">🎰 כל המשחקים</h2>
    <Lobby />
    <h2 className="section-title">🏆 עוד ב-Royal Casino</h2>
    <div className="grid">
      <div className="card"><h2>🏆 טבלת מובילים וטורנירים</h2>
        <p className="muted">מי מוביל ביתרה וב-XP, ודירוג טורנירים.</p>
        <Link className="btn" href="/leaderboard">לצפייה</Link></div>
      <div className="card"><h2>👛 ארנק ופרופיל</h2>
        <p className="muted">יתרה, רמה ו-VIP, סטטיסטיקה והיסטוריה מלאה.</p>
        <Link className="btn" href="/dashboard">לארנק שלי</Link></div>
      <div className="card"><h2>✈️ בוט Telegram</h2>
        <p className="muted">אותו חשבון ואותה יתרה גם בטלגרם. הפק קוד קישור מהפרופיל.</p>
        <Link className="btn" href="/profile">לקישור החשבון</Link></div>
    </div>
  </>);
}
