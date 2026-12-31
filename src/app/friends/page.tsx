"use client";
import "./extra.css";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { HelpButton } from "@/components/help";

export default function FriendsPage() {
  const [me, setMe] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [data, setData] = useState<any>({ friends: [], incoming: [], outgoing: [], blocked: [] });
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api("/api/friends").then(setData).catch(() => {}), []);
  useEffect(() => {
    api("/api/auth/me").then(d => setMe(d.user)).catch(() => setMe(null)).finally(() => setAuthChecked(true));
    load();
    const t = setInterval(load, 15000); // keep requests/presence fresh
    return () => clearInterval(t);
  }, [load]);

  const act = async (fn: () => Promise<any>, okMsg?: string) => {
    setBusy(true); setMsg("");
    try { await fn(); if (okMsg) setMsg(okMsg); load(); if (query.trim().length >= 2) search(); }
    catch (e: any) { setMsg(e?.message || "שגיאה"); }
    finally { setBusy(false); }
  };
  const friendAction = (action: string, userId: string, okMsg?: string) =>
    act(() => api("/api/friends", { action, userId }), okMsg);
  const search = () => {
    if (query.trim().length < 2) { setResults([]); return; }
    api(`/api/friends/search?q=${encodeURIComponent(query.trim())}`)
      .then(d => setResults(d.users)).catch((e: any) => setMsg(e.message));
  };

  if (!authChecked) return <><h1>חברים 🤝</h1><div className="card">טוען…</div></>;
  if (!me) return (<><h1>חברים 🤝</h1>
    <div className="card"><p>כדי לנהל חברים צריך להתחבר.</p>
    <a className="btn big" href="/login">התחברות</a></div></>);

  const presence = (p: any) => p.online
    ? <span><span className="dot on" />מחובר עכשיו</span>
    : p.lastSeenAt
      ? <span className="muted"><span className="dot" />נראה לאחרונה {new Date(p.lastSeenAt).toLocaleString("he-IL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
      : <span className="muted"><span className="dot" />לא מחובר</span>;

  return (<>
    <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><h1 style={{margin:0}}>חברים 🤝</h1><HelpButton topicKey="rooms" /></div>
    <p className="muted">הוסיפו חברים, ואז הזמינו אותם לחדר פרטי עם קוד ההזמנה מ<a href="/rooms">עמוד החדרים</a>.</p>
    {msg && <p className="ok">{msg}</p>}

    <div className="card">
      <h2>חיפוש שחקנים</h2>
      <div className="search-row">
        <input value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === "Enter" && search()}
          placeholder="שם משתמש (לפחות 2 תווים)" aria-label="חיפוש שחקן" />
        <button onClick={search} disabled={busy}>חיפוש</button>
      </div>
      {results.map(r => (
        <div className="friend-row" key={r.userId}>
          <span className="avatar">🎩</span>
          <div className="grow"><b>{r.username}</b></div>
          {r.relation === "ACCEPTED" && <span className="muted">כבר חברים ✓</span>}
          {r.relation === "PENDING_OUT" && <span className="muted">בקשה נשלחה…</span>}
          {r.relation === "PENDING_IN" &&
            <button disabled={busy} onClick={() => friendAction("accept", r.userId, `${r.username} נוסף לחברים 🎉`)}>אישור בקשה</button>}
          {!r.relation &&
            <button disabled={busy} onClick={() => friendAction("request", r.userId, `בקשת חברות נשלחה ל־${r.username}`)}>הוספת חבר</button>}
        </div>
      ))}
      {query.trim().length >= 2 && !results.length && <p className="muted">לא נמצאו שחקנים עם שם כזה.</p>}
    </div>

    {!!data.incoming.length && (
      <div className="card">
        <h2>בקשות חברות נכנסות <span className="badge">{data.incoming.length}</span></h2>
        {data.incoming.map((p: any) => (
          <div className="friend-row" key={p.friendshipId}>
            <span className="avatar">🎩</span>
            <div className="grow"><b>{p.username}</b><br />{presence(p)}</div>
            <button disabled={busy} onClick={() => friendAction("accept", p.userId, `${p.username} נוסף לחברים 🎉`)}>אישור</button>
            <button className="ghost" disabled={busy} onClick={() => friendAction("reject", p.userId)}>דחייה</button>
            <button className="danger" disabled={busy} onClick={() => friendAction("block", p.userId, `${p.username} נחסם`)}>חסימה</button>
          </div>
        ))}
      </div>
    )}

    <div className="card">
      <h2>החברים שלי ({data.friends.length})</h2>
      {!data.friends.length && <p className="muted">אין חברים עדיין — חפשו שחקן למעלה ושלחו בקשת חברות.</p>}
      {data.friends.map((p: any) => (
        <div className="friend-row" key={p.friendshipId}>
          <span className="avatar">🎩</span>
          <div className="grow"><b>{p.username}</b><br />{presence(p)}</div>
          <a className="btn ghost" href="/rooms">הזמנה לחדר 🎲</a>
          <button className="ghost" disabled={busy} onClick={() => friendAction("remove", p.userId, `${p.username} הוסר מהחברים`)}>הסרה</button>
          <button className="danger" disabled={busy} onClick={() => friendAction("block", p.userId, `${p.username} נחסם`)}>חסימה</button>
        </div>
      ))}
    </div>

    {!!data.outgoing.length && (
      <div className="card">
        <h2>בקשות ששלחתי</h2>
        {data.outgoing.map((p: any) => (
          <div className="friend-row" key={p.friendshipId}>
            <span className="avatar">🎩</span>
            <div className="grow"><b>{p.username}</b><br /><span className="muted">ממתין לאישור…</span></div>
            <button className="ghost" disabled={busy} onClick={() => friendAction("cancel", p.userId)}>ביטול בקשה</button>
          </div>
        ))}
      </div>
    )}

    {!!data.blocked.length && (
      <div className="card">
        <h2>חסומים</h2>
        {data.blocked.map((p: any) => (
          <div className="friend-row" key={p.friendshipId}>
            <span className="avatar">🚫</span>
            <div className="grow"><b>{p.username}</b></div>
            <button className="ghost" disabled={busy} onClick={() => friendAction("unblock", p.userId, `החסימה של ${p.username} הוסרה`)}>הסרת חסימה</button>
          </div>
        ))}
      </div>
    )}
  </>);
}
