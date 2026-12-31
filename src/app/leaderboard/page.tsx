"use client";
import { useEffect, useState } from "react";
import { api } from "@/components/api";
export default function Leaderboard() {
  const [lb, setLb] = useState<any>(null); const [tournaments, setTournaments] = useState<any[]>([]); const [msg, setMsg] = useState("");
  const load = () => { api("/api/leaderboard").then(setLb).catch(() => {}); api("/api/tournaments").then(d => setTournaments(d.tournaments)).catch(() => {}); };
  useEffect(load, []);
  const table = (title: string, rows: any[]) => (
    <div className="card"><h2>{title}</h2>
      <table><thead><tr><th>#</th><th>משתמש</th><th>יתרה</th><th>רמה</th><th>VIP</th></tr></thead>
      <tbody>{rows?.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.username}</td><td>{r.balance}</td><td>{r.level}</td><td>{r.vipTier}</td></tr>)}</tbody></table>
      {!rows?.length && <p>אין עדיין משתמשים.</p>}</div>
  );
  return (<><h1>טבלת מובילים וטורנירים 🏆</h1>
    <div className="grid">{table("מובילי יתרה", lb?.byBalance)}{table("מובילי XP", lb?.byXp)}</div>
    <h2>טורנירים — טבלת דירוג בלבד, ללא פרסים</h2>
    {msg && <p className="ok">{msg}</p>}
    {!tournaments.length && <div className="card">אין טורנירים כרגע.</div>}
    {tournaments.map(t => (
      <div className="card" key={t.id}><h3>{t.name}</h3>
        <p className="muted">{t.status === "OPEN" ? "פתוח להצטרפות" : "הסתיים"}</p>
        {t.standings.map((s: any, i: number) => <p key={s.userId}>{i + 1}. {s.username} · רווח {s.profit} · {s.games} משחקים</p>)}
        {t.status === "OPEN" && <button onClick={async () => { try { await api("/api/tournaments", { tournamentId: t.id }); setMsg("נרשמת לטורניר"); load(); } catch (e: any) { setMsg(e.message); } }}>הצטרף בחינם</button>}
      </div>
    ))}</>);
}
