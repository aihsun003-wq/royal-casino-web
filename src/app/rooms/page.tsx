"use client";
import "./extra.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { HelpButton } from "@/components/help";

const DICE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const STATUS_HE: Record<string, string> = { WAITING: "חדר המתנה", PLAYING: "משחק פעיל", FINISHED: "המשחק הסתיים" };

export default function RoomsPage() {
  const [me, setMe] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [myRooms, setMyRooms] = useState<any[]>([]);
  const [snap, setSnap] = useState<any>(null); // current room snapshot
  const [joinCode, setJoinCode] = useState("");
  const [roomName, setRoomName] = useState("");
  const [chatText, setChatText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const roomIdRef = useRef<string | null>(null);

  const fail = (e: any) => setMsg(e?.message || "שגיאה");
  const loadMine = useCallback(() => api("/api/rooms").then(d => setMyRooms(d.rooms)).catch(() => {}), []);
  const loadSnap = useCallback(async (id: string) => {
    const d = await api(`/api/rooms/${id}`);
    if (roomIdRef.current === id) setSnap(d);
    return d;
  }, []);

  const enterRoom = useCallback(async (id: string) => {
    roomIdRef.current = id;
    setMsg("");
    try { await loadSnap(id); } catch (e) { roomIdRef.current = null; fail(e); }
  }, [loadSnap]);

  useEffect(() => {
    api("/api/auth/me").then(d => setMe(d.user)).catch(() => setMe(null)).finally(() => setAuthChecked(true));
    loadMine();
    const q = new URLSearchParams(window.location.search);
    const code = q.get("code"); const room = q.get("room");
    if (room) enterRoom(room);
    else if (code) setJoinCode(code.toUpperCase());
  }, [loadMine, enterRoom]);

  // Polling sync (2.5s) while inside a room: members, presence, chat, duel state.
  useEffect(() => {
    if (!snap?.room?.id) return;
    const id = snap.room.id;
    const t = setInterval(() => {
      loadSnap(id).catch(e => {
        if (String(e?.message).includes("נסגר") || String(e?.message).includes("לא נמצא")) {
          roomIdRef.current = null; setSnap(null); setMsg("החדר נסגר"); loadMine();
        }
      });
    }, 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap?.room?.id]);

  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight }); }, [snap?.messages?.length]);

  const act = async (fn: () => Promise<any>, after?: (d: any) => void) => {
    setBusy(true); setMsg("");
    try { const d = await fn(); after?.(d); loadMine(); }
    catch (e) { fail(e); }
    finally { setBusy(false); }
  };
  const roomAction = (action: string, extra: any = {}) =>
    act(() => api(`/api/rooms/${snap.room.id}`, { action, ...extra }), d => { if (d?.room) setSnap(d); });

  if (!authChecked) return <><h1>חדרים פרטיים 👥</h1><div className="card">טוען…</div></>;
  if (!me) return (<><h1>חדרים פרטיים 👥</h1>
    <div className="card"><p>כדי לפתוח חדר או להצטרף לחדר של חברים צריך להתחבר.</p>
    <a className="btn big" href="/login">התחברות</a></div></>);

  // ---------- inside a room ----------
  if (snap?.room) {
    const { room, members, messages } = snap;
    const state = room.state ?? {};
    const myMember = members.find((m: any) => m.userId === me.id);
    const isHost = room.hostId === me.id;
    const myTurn = state.phase === "playing" && state.turnUserId === me.id;
    const winner = members.find((m: any) => m.userId === state.winnerId);
    const inviteLink = typeof window !== "undefined" ? `${window.location.origin}/rooms?code=${room.code}` : "";
    const copy = async (text: string, label: string) => {
      try { await navigator.clipboard.writeText(text); setMsg(`${label} הועתק ✓`); }
      catch { setMsg(text); }
    };
    return (<>
      <h1>{room.name} 🎲</h1>
      <p className="muted">דו־קרב קוביות בין חברים — בלי הימורים ובלי מטבעות, רק נקודות וכבוד. הראשון ל־{state.target ?? 3} נקודות מנצח.</p>
      {msg && <p className="ok">{msg}</p>}
      <div className="card">
        <p className="muted" style={{ textAlign: "center", margin: 0 }}>קוד הזמנה לחברים</p>
        <div className="room-code">{room.code}</div>
        <div className="actions">
          <button className="ghost" onClick={() => copy(room.code, "הקוד")}>העתקת קוד</button>
          <button className="ghost" onClick={() => copy(inviteLink, "קישור ההזמנה")}>העתקת קישור הזמנה</button>
        </div>
        <p style={{ textAlign: "center" }}><span className="pill gold">{STATUS_HE[room.status] ?? room.status}</span>{" "}
          <span className="pill">{members.length}/{room.maxPlayers} שחקנים</span></p>
      </div>

      <div className="card">
        <h2>{state.phase === "playing" ? `סיבוב ${state.round}` : state.phase === "finished" ? "תוצאה סופית" : "חדר המתנה"}</h2>
        {state.phase === "finished" && <p style={{ fontSize: 20 }}>🏆 {winner ? `${winner.username} ניצח!` : "המשחק הסתיים"}</p>}
        {state.phase === "playing" && <p className="muted">{myTurn ? "התור שלך — זרוק קוביות! 🎲" : `ממתינים ל־${members.find((m: any) => m.userId === state.turnUserId)?.username ?? "שחקן"}…`}</p>}
        {state.phase === "waiting" && <p className="muted">סמנו ״מוכן״, וכשכולם מוכנים המארח מתחיל את דו־קרב הקוביות.</p>}
        <div className="member-grid">
          {members.map((m: any) => {
            const roll = state.rolls?.[m.userId] ?? state.lastRound?.rolls?.[m.userId];
            return (
              <div key={m.userId} className={`member${state.turnUserId === m.userId ? " turn" : ""}`}>
                <div className="avatar">{m.isHost ? "👑" : "🎩"}</div>
                <b>{m.username}{m.userId === me.id ? " (אתה)" : ""}</b>
                <div><span className={`dot${m.online ? " on" : ""}`} />{m.online ? "מחובר" : "לא מחובר"}</div>
                <div className="dice">{roll ? `${DICE[roll[0]]}${DICE[roll[1]]}` : "· ·"}</div>
                <div className="score">{m.score} נקודות</div>
                {room.status !== "PLAYING" && <span className={`pill ${m.ready ? "on" : "off"}`}>{m.ready ? "מוכן ✓" : "לא מוכן"}</span>}
                {isHost && m.userId !== me.id && room.status !== "PLAYING" &&
                  <div style={{ marginTop: 8 }}><button className="ghost" disabled={busy}
                    onClick={() => roomAction("kick", { targetUserId: m.userId })}>הוצא מהחדר</button></div>}
              </div>
            );
          })}
        </div>
        <div className="actions">
          {room.status !== "PLAYING" && myMember && !isHost &&
            <button disabled={busy} onClick={() => roomAction("ready", { ready: !myMember.ready })}>
              {myMember.ready ? "ביטול מוכנות" : "אני מוכן ✓"}</button>}
          {isHost && room.status === "WAITING" &&
            <button disabled={busy || members.length < 2} onClick={() => roomAction("start")}>
              {members.length < 2 ? "ממתין לשחקן נוסף…" : "התחלת דו־קרב קוביות 🎲"}</button>}
          {state.phase === "playing" &&
            <button disabled={busy || !myTurn} onClick={() => roomAction("roll")}>
              {myTurn ? "זריקת קוביות 🎲" : "ממתין לתור…"}</button>}
          {isHost && room.status === "FINISHED" &&
            <button disabled={busy} onClick={() => roomAction("rematch")}>משחק חוזר 🔁</button>}
        </div>
        <div className="actions">
          <button className="ghost" disabled={busy} onClick={() =>
            act(() => api(`/api/rooms/${room.id}`, { action: "leave" }),
              () => { roomIdRef.current = null; setSnap(null); })}>עזיבת החדר</button>
          {isHost && <button className="danger" disabled={busy} onClick={() =>
            act(() => api(`/api/rooms/${room.id}`, { action: "close" }),
              () => { roomIdRef.current = null; setSnap(null); })}>סגירת החדר</button>}
        </div>
      </div>

      <div className="card">
        <h2>צ׳אט החדר 💬</h2>
        <div className="chat-box" ref={chatRef}>
          {messages.map((m: any) => m.kind === "system"
            ? <div key={m.id} className="chat-msg system">{m.body}</div>
            : <div key={m.id} className={`chat-msg${m.userId === me.id ? " mine" : ""}`}>
                <b>{m.username}<time>{new Date(m.createdAt).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</time></b>
                {m.body}
              </div>)}
          {!messages.length && <p className="muted">אין הודעות עדיין — אמרו שלום 👋</p>}
        </div>
        <form className="chat-form" onSubmit={e => {
          e.preventDefault();
          const text = chatText.trim(); if (!text) return;
          setChatText("");
          act(() => api(`/api/rooms/${room.id}/chat`, { body: text }), () => loadSnap(room.id));
        }}>
          <input value={chatText} onChange={e => setChatText(e.target.value)} maxLength={300}
            placeholder="כתבו הודעה לחדר…" aria-label="הודעה לצ׳אט" />
          <button type="submit" disabled={busy || !chatText.trim()}>שליחה</button>
        </form>
      </div>
    </>);
  }

  // ---------- lobby ----------
  return (<>
    <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><h1 style={{margin:0}}>חדרים פרטיים 👥</h1><HelpButton topicKey="rooms" /></div>
    <p className="muted">פתחו חדר פרטי, שתפו קוד הזמנה עם חברים, שוחחו בצ׳אט ושחקו דו־קרב קוביות — בלי הימורים ובלי מטבעות.</p>
    {msg && <p className="error">{msg}</p>}
    <div className="grid">
      <div className="card">
        <h2>פתיחת חדר חדש</h2>
        <label>שם החדר (לא חובה)
          <input value={roomName} onChange={e => setRoomName(e.target.value)} maxLength={40} placeholder={`החדר של ${me.username}`} />
        </label>
        <button className="big" disabled={busy} onClick={() =>
          act(() => api("/api/rooms", { name: roomName }), d => enterRoom(d.roomId))}>
          פתיחת חדר 🎲</button>
      </div>
      <div className="card">
        <h2>הצטרפות עם קוד</h2>
        <div className="join-row">
          <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} maxLength={6}
            placeholder="ABC123" aria-label="קוד הזמנה" dir="ltr" />
          <button disabled={busy || joinCode.trim().length < 6} onClick={() =>
            act(() => api("/api/rooms/join", { code: joinCode }), d => enterRoom(d.roomId))}>
            הצטרפות</button>
        </div>
        <p className="muted">קיבלתם קוד מחבר? הזינו אותו כאן ותיכנסו לחדר שלו.</p>
      </div>
    </div>
    <div className="card">
      <h2>החדרים שלי</h2>
      {!myRooms.length && <p className="muted">אין חדרים פתוחים כרגע. פתחו חדר או הצטרפו עם קוד.</p>}
      {myRooms.map(r => (
        <div className="room-row" key={r.id}>
          <div className="grow">
            <b>{r.name}</b>{r.isHost ? " 👑" : ""}<br />
            <span className="muted">קוד <span className="num">{r.code}</span> · {r.memberCount}/{r.maxPlayers} שחקנים · {STATUS_HE[r.status] ?? r.status}</span>
          </div>
          <button disabled={busy} onClick={() => enterRoom(r.id)}>כניסה לחדר</button>
        </div>
      ))}
    </div>
    <p className="muted">מחפשים עם מי לשחק? <a href="/friends">עברו לחברים</a> והזמינו אותם עם קוד החדר.</p>
  </>);
}
