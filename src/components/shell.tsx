"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./api";
import { isMuted, setMuted, sfx } from "./sound";

export const fmt = (n: number) => n.toLocaleString("he-IL");
/** Tell the header balance pill to update after a game/prediction. */
export const setGlobalBalance = (balance: number) =>
  window.dispatchEvent(new CustomEvent("rc:balance", { detail: balance }));

const NAV = [
  { href: "/", label: "בית", icon: "🏠" },
  { href: "/games", label: "משחקים", icon: "🎰" },
  { href: "/sports", label: "ספורט", icon: "⚽" },
  { href: "/rooms", label: "חדרים", icon: "👥" },
  { href: "/dashboard", label: "ארנק", icon: "👛" },
];
const TOP = [
  ...NAV,
  { href: "/friends", label: "חברים", icon: "🤝" },
  { href: "/profile", label: "פרופיל", icon: "👑" },
  { href: "/leaderboard", label: "מובילים וטורנירים", icon: "🏆" },
  { href: "/help", label: "הסברים", icon: "❓" },
  { href: "/admin", label: "ניהול", icon: "🛡️" },
];

export function Shell() {
  const pathname = usePathname() || "/";
  const [user, setUser] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [muted, setMutedState] = useState(false);
  useEffect(() => { setMutedState(isMuted()); }, []);
  useEffect(() => {
    api("/api/auth/me").then(d => setUser(d.user)).catch(() => setUser(null)).finally(() => setLoaded(true));
    const onBalance = (e: Event) =>
      setUser((u: any) => (u ? { ...u, balance: (e as CustomEvent).detail } : u));
    window.addEventListener("rc:balance", onBalance);
    return () => window.removeEventListener("rc:balance", onBalance);
  }, [pathname]);
  const isAdmin = user?.role === "ADMIN";
  const topNav = TOP.filter(n => n.href !== "/admin" || isAdmin);
  const bottomNav = isAdmin ? [...NAV, { href: "/admin", label: "ניהול", icon: "👑" }] : NAV;
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  return (
    <>
      <header className="topbar">
        <Link className="logo" href="/" dir="ltr"><span className="logo-fog">FOG</span><span className="logo-sub">ROYAL CASINO</span></Link>
        {user && (<nav className="topnav">
          {topNav.map(n => (
            <Link key={n.href} href={n.href} className={isActive(n.href) ? "active" : ""}>{n.label}</Link>
          ))}
        </nav>)}
        <button type="button" className="ghost mute-btn" aria-label={muted ? "הפעל צלילים" : "השתק צלילים"}
          onClick={() => { const m = !muted; setMuted(m); setMutedState(m); if (!m) sfx("click"); }}>
          {muted ? "🔇" : "🔊"}
        </button>
        {isAdmin && (
          <Link className="admin-btn" href="/admin" aria-label="פאנל ניהול">👑 פאנל ניהול</Link>
        )}
        {loaded && user ? (
          <Link className="balance-pill" href="/dashboard" aria-label="יתרה">
            <span className="coin" />
            <span className="num">{fmt(user.balance)}</span>
            <small>מטבעות</small>
          </Link>
        ) : loaded ? (
          <span style={{ marginInlineStart: "auto", display: "flex", gap: 8 }}>
            <Link className="btn ghost" href="/register" style={{ minHeight: 44 }}>הרשמה</Link>
            <Link className="btn" href="/login" style={{ minHeight: 44 }}>התחברות</Link>
          </span>
        ) : null}
      </header>
      {user && (<nav className={`bottomnav${isAdmin ? " with-admin" : ""}`} aria-label="ניווט ראשי">
        {bottomNav.map(n => (
          <Link key={n.href} href={n.href} className={isActive(n.href) ? "active" : ""}>
            <span className="ic">{n.icon}</span>{n.label}
          </Link>
        ))}
      </nav>)}
    </>
  );
}
