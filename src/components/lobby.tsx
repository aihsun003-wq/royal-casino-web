"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "./api";

export const GAMES = [
  { key: "roulette", href: "/games/roulette", icon: "🎡", name: "רולטה אירופית", desc: "גלגל אמיתי · הימורים על כל הלוח · עד ×36", tag: "הכי פופולרי" },
  { key: "blackjack", href: "/games/blackjack", icon: "🃏", name: "בלאק ג׳ק", desc: "נגד הדילר · בלאק ג׳ק משלם ×2.5", tag: "קלאסי" },
  { key: "crash", href: "/games/crash", icon: "🚀", name: "קרראש", desc: "המכפיל עולה — משוך לפני ההתרסקות", tag: "מהיר" },
  { key: "mines", href: "/games/mines", icon: "💣", name: "מוקשים", desc: "חשוף יהלומים, הימנע ממוקשים, משוך בזמן", tag: "אסטרטגיה" },
  { key: "slots", href: "/games/slots", icon: "🎰", name: "מכונת מזל", desc: "שלושה 7 = ×250", tag: "עד ×250" },
  { key: "plinko", href: "/games/plinko", icon: "🔴", name: "פלינקו", desc: "הכדור נופל בין הפינים · עד ×10", tag: "עד ×10" },
  { key: "dice", href: "/games/dice", icon: "🎲", name: "קוביות", desc: "בחר יעד 2–98 וקבע את הסיכון בעצמך", tag: "אתה קובע" },
  { key: "wheel", href: "/games/wheel", icon: "🎯", name: "גלגל מזל", desc: "סיבוב אחד, עד ×10", tag: "עד ×10" },
];

export function Lobby() {
  const [configs, setConfigs] = useState<any[]>([]);
  useEffect(() => { api("/api/games").then(d => setConfigs(d.games)).catch(() => {}); }, []);
  const enabled = (k: string) => configs.find(c => c.key === k)?.enabled !== false;
  return (
    <div className="lobby">
      {GAMES.map(g => (
        <Link key={g.key} href={g.href}
          className={`game-card ${enabled(g.key) ? "" : "disabled"}`}
          aria-label={g.name}>
          <div className={`art art-${g.key}`}>{g.icon}</div>
          <span className="tag">{enabled(g.key) ? g.tag : "מושבת כרגע"}</span>
          <div className="meta"><b>{g.name}</b><span>{g.desc}</span></div>
        </Link>
      ))}
      <Link href="/games/poker" className="game-card" aria-label="פוקר">
        <div className="art art-poker">♠️</div>
        <span className="tag">נגד בוטים</span>
        <div className="meta"><b>פוקר</b><span>Texas Hold'em ואומהה · שולחן מלא</span></div>
      </Link>
      <Link href="/rooms" className="game-card" aria-label="חדרים וחברים">
        <div className="art art-rooms">👥</div>
        <span className="tag">עם חברים</span>
        <div className="meta"><b>חדרים וחברים</b><span>חדר פרטי בקוד הזמנה + צ׳אט</span></div>
      </Link>
      <Link href="/sports" className="game-card" aria-label="ספורט ותחזיות">
        <div className="art art-sports">⚽</div>
        <span className="tag">כדורגל ישראלי</span>
        <div className="meta"><b>ספורט ותחזיות</b><span>תחזיות על משחקים עם יחסים נשמרים</span></div>
      </Link>
    </div>
  );
}
