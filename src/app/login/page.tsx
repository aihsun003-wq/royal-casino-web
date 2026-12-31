"use client";
import Link from "next/link";
import { useState } from "react";
import { api , appPath } from "@/components/api";
import { AuthVideoBackground } from "@/components/videoBg";
export default function Login() {
  const [username, setUsername] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setMsg("");
    try { await api("/api/auth/login", { username: username.trim(), password }); location.href = appPath("/games"); }
    catch (e: any) { setMsg(e.message); setBusy(false); }
  }
  return (<>
    <AuthVideoBackground />
    <div className="card auth-card">
      <div style={{ textAlign: "center", fontSize: 46 }}>👑</div>
      <div className="fog-logo" dir="ltr" style={{ textAlign: "center" }}>FOG</div>
      <h1 style={{ textAlign: "center" }}>התחברות</h1>
      <label>שם משתמש<input autoComplete="username" dir="ltr" value={username}
        onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></label>
      <label>סיסמה<input type="password" autoComplete="current-password" value={password}
        onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></label>
      {msg && <p className="error" role="alert">{msg}</p>}
      <button disabled={busy || !username || !password} onClick={submit}>{busy ? "מתחבר…" : "התחבר"}</button>
      <p className="muted" style={{ textAlign: "center" }}>אין לך חשבון? <Link href="/register">הרשמה</Link></p>
      <p className="muted" style={{ textAlign: "center" }}>ההתחברות נשמרת במכשיר למשך 7 ימים — גם אחרי סגירת הדפדפן וכיבוי הטלפון.</p>
    </div>
  </>);
}
