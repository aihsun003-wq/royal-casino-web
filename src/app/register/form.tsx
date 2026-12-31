"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api , appPath } from "@/components/api";
import { AuthVideoBackground } from "@/components/videoBg";

/** Client-side mirror of the server password policy (server re-checks). */
function strength(pw: string): { ok: boolean; score: number; message: string } {
  if (pw.length < 6) return { ok: false, score: 0, message: "הסיסמה חייבת לפחות 6 תווים" };
  let score = 1;
  if (pw.length >= 10) score++;
  if (pw.length >= 14) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  score = Math.min(4, score);
  return { ok: true, score, message: `חוזק סיסמה: ${["חלשה", "בינונית", "טובה", "חזקה", "חזקה מאוד"][score]}` };
}

declare global { interface Window { turnstile?: any } }

export function RegisterForm({ siteKey }: { siteKey: string | null }) {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  // Turnstile loads ONLY on this screen (performance requirement).
  useEffect(() => {
    if (!siteKey) return;
    const render = () => {
      if (window.turnstile && widgetRef.current && !widgetId.current) {
        widgetId.current = window.turnstile.render(widgetRef.current, {
          sitekey: siteKey,
          theme: "dark",
          callback: (t: string) => setToken(t),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
      }
    };
    if (window.turnstile) { render(); return; }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [siteKey]);

  const pw = strength(password);
  const canSubmit = !busy && displayName.trim().length >= 2 && username.trim().length >= 3
    && pw.ok && (!siteKey || !!token);

  async function submit() {
    if (!canSubmit) return;
    setBusy(true); setMsg("");
    try {
      await api("/api/auth/register", {
        displayName: displayName.trim(), username: username.trim(), password,
        turnstileToken: token || undefined,
      });
      location.href = appPath("/dashboard");
    } catch (e: any) {
      setMsg(e.message); setBusy(false);
      // Token is single-use: reset the widget so a retry gets a fresh one.
      setToken("");
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    }
  }

  return (<>
    <AuthVideoBackground />
    <div className="card auth-card">
      <div style={{ textAlign: "center", fontSize: 46 }}>👑</div>
      <div className="fog-logo" dir="ltr" style={{ textAlign: "center" }}>FOG</div>
      <h1 style={{ textAlign: "center" }}>הרשמה ל-Royal Casino</h1>
      <p className="disclaimer" style={{ textAlign: "center" }}>
        היתרה ההתחלתית היא 0 מטבעות. לקבלת מטבעות פנה למנהל בפרטי.</p>
      <label>שם לתצוגה (יופיע במשחקים)
        <input autoComplete="name" value={displayName} maxLength={40}
          onChange={e => setDisplayName(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></label>
      <label>שם משתמש (אנגלית/מספרים, 3–32 תווים)
        <input autoComplete="username" dir="ltr" value={username}
          onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></label>
      <label>סיסמה (לפחות 6 תווים)
        <input type="password" autoComplete="new-password" value={password}
          onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></label>
      {password && (
        <div aria-live="polite">
          <div style={{ display: "flex", gap: 4, margin: "4px 0" }}>
            {[0, 1, 2, 3].map(i => (
              <span key={i} style={{
                flex: 1, height: 6, borderRadius: 3,
                background: pw.ok && i < pw.score ? "var(--gold, #d4af37)" : "rgba(255,255,255,.15)",
              }} />
            ))}
          </div>
          <small className="muted">{pw.message}</small>
        </div>
      )}
      {siteKey && <div ref={widgetRef} style={{ display: "flex", justifyContent: "center", margin: "10px 0" }} />}
      {msg && <p className="error" role="alert">{msg}</p>}
      <button disabled={!canSubmit} onClick={submit}>{busy ? "נרשם…" : "הירשם"}</button>
      <p className="muted" style={{ textAlign: "center" }}>כבר יש לך חשבון? <Link href="/login">התחברות</Link></p>
      <p className="splash-note" style={{ textAlign: "center" }}>מטבעות וירטואליים בלבד, ללא ערך כספי.</p>
    </div>
  </>);
}
