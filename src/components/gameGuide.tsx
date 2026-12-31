"use client";
/**
 * Shared "how to play + paytable" panel for game pages (Stage 2 polish).
 * Pure presentation; payouts shown here must mirror src/lib/games.ts.
 * Virtual coins only — no prizes, no cash value.
 */
export function GameGuide({ title, steps, paytable, note }: {
  title: string;
  steps: string[];
  paytable: { label: string; value: string }[];
  note?: string;
}) {
  return (
    <section aria-label={`איך משחקים — ${title}`} style={{
      margin: "14px 0", padding: "18px 16px", borderRadius: 20,
      border: "1px solid var(--line)",
      background:
        "radial-gradient(520px 200px at 50% -60px, rgba(245,215,110,.14), transparent 65%)," +
        "linear-gradient(180deg, #211a10, #14100a)",
      boxShadow: "0 18px 38px rgba(0,0,0,.55), inset 0 1px 0 rgba(245,215,110,.22)",
    }}>
      <h2 style={{ margin: "0 0 10px", fontSize: 20 }}>📖 איך משחקים — {title}</h2>
      <ol style={{ margin: "0 0 14px", paddingInlineStart: 22, lineHeight: 1.75, color: "#efe6cf" }}>
        {steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "var(--gold2)" }}>🏆 טבלת תשלומים (מטבעות וירטואליים)</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(150px,100%),1fr))", gap: 8 }}>
        {paytable.map((p, i) => (
          <div key={i} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
            padding: "10px 12px", borderRadius: 12, minHeight: 48,
            background: "linear-gradient(180deg, rgba(255,243,196,.10), rgba(0,0,0,.35))",
            border: "1px solid rgba(212,175,55,.35)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,.14), 0 6px 14px rgba(0,0,0,.4)",
            fontWeight: 700,
          }}>
            <span>{p.label}</span>
            <span className="num" style={{ color: "var(--gold3)", fontWeight: 900, whiteSpace: "nowrap" }}>{p.value}</span>
          </div>
        ))}
      </div>
      {note && <p className="muted" style={{ margin: "12px 0 0" }}>{note}</p>}
    </section>
  );
}
