"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sfx } from "./sound";
import { HomeVideoBackground } from "./videoBg";

/**
 * Full-screen entry splash, once per browser session.
 * Choice is stored in sessionStorage so deep links are never blocked afterwards.
 */
export function Splash() {
  const [show, setShow] = useState(false);
  const router = useRouter();
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("rc_entered")) setShow(true);
    } catch { /* private mode: skip splash */ }
  }, []);
  if (!show) return null;
  const choose = (href: string) => {
    sfx("spin");
    try { sessionStorage.setItem("rc_entered", "1"); } catch {}
    setShow(false);
    router.push(href);
  };
  return (
    <div className="splash" role="dialog" aria-label="כניסה ל-Royal Casino">
      <HomeVideoBackground />
      <div className="splash-inner">
        <div className="splash-crown">👑</div>
        <h1 className="fog-logo" dir="ltr">FOG</h1>
        <div className="fog-sub" dir="ltr">ROYAL CASINO</div>
        <p className="splash-sub">ברוכים הבאים לממלכה</p>
        <div className="splash-choices">
          <button type="button" className="splash-card" onClick={() => choose("/games")}>
            <span className="splash-ic">🎰</span>
            <b>קזינו</b>
            <small>רולטה, בלאק ג׳ק ועוד משחקים</small>
          </button>
          <button type="button" className="splash-card" onClick={() => choose("/sports")}>
            <span className="splash-ic">⚽</span>
            <b>הימורי כדורגל</b>
            <small>ליגת העל — תחזיות ותוצאות חיות</small>
          </button>
        </div>
        <p className="splash-note">מטבעות וירטואליים בלבד, ללא ערך כספי.</p>
      </div>
    </div>
  );
}
