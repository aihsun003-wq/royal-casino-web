/** Pure football logic: betting window, provider status mapping, 1X2 settlement, Hebrew names. */

export const BET_OPEN_MS = 48 * 60 * 60 * 1000; // opens 48h before kickoff
export const BET_CLOSE_MS = 10 * 60 * 1000; // closes 10min before kickoff

export type BettingWindowState = "before" | "open" | "closed";
export interface BettingWindow {
  state: BettingWindowState;
  opensAt: Date;
  closesAt: Date;
  msToOpen: number; // >0 only when state === "before"
  msToClose: number; // >0 only when state === "open"
}

export function bettingWindow(startsAt: Date, now: Date = new Date()): BettingWindow {
  const opensAt = new Date(startsAt.getTime() - BET_OPEN_MS);
  const closesAt = new Date(startsAt.getTime() - BET_CLOSE_MS);
  const t = now.getTime();
  const state: BettingWindowState = t < opensAt.getTime() ? "before" : t < closesAt.getTime() ? "open" : "closed";
  return {
    state, opensAt, closesAt,
    msToOpen: Math.max(0, opensAt.getTime() - t),
    msToClose: Math.max(0, closesAt.getTime() - t),
  };
}

export function bettingWindowError(startsAt: Date, now: Date = new Date()): string | null {
  const w = bettingWindow(startsAt, now);
  if (w.state === "before") return "ההימורים על משחק זה עדיין לא נפתחו — הם נפתחים 48 שעות לפני שריקת הפתיחה";
  if (w.state === "closed") return "ההימורים על משחק זה נסגרו — ההימורים נסגרים 10 דקות לפני שריקת הפתיחה";
  return null;
}

/** Provider status (PitchAPI words; legacy API-Football codes kept) -> our MatchStatus. */
export function mapProviderStatus(raw: string | null | undefined): string {
  switch ((raw || "").trim().toLowerCase()) {
    case "": case "ns": case "tbd": case "not_started": case "scheduled": case "upcoming": case "fixture":
      return "SCHEDULED";
    case "1h": case "ht": case "2h": case "et": case "bt": case "p": case "susp": case "int":
    case "live": case "started": case "in_play": case "inplay": case "playing": case "halftime": case "half_time":
      return "LIVE";
    case "ft": case "aet": case "pen": case "finished": case "full_time": case "fulltime": case "ended": case "awarded":
      return "FINISHED";
    case "pst": case "postponed": case "delayed": return "POSTPONED";
    case "canc": case "abd": case "awd": case "wo": case "cancelled": case "canceled": case "abandoned":
      return "CANCELLED";
    default: return "SCHEDULED";
  }
}

export interface StandingInputTeam { id: string; name: string; logoUrl?: string | null; externalRef?: string | null }
export interface StandingInputMatch {
  homeTeamId: string; awayTeamId: string;
  homeScore: number | null; awayScore: number | null; startsAt?: Date | string;
}
export interface ComputedStanding {
  rank: number; teamId: string; teamExternalId: string | null; name: string; logoUrl: string | null;
  points: number; played: number; win: number; draw: number; lose: number;
  goalsFor: number; goalsAgainst: number; goalsDiff: number; form: string | null;
}

/** League table computed by us from finished matches only (PitchAPI has no standings endpoint). */
export function computeStandings(teams: StandingInputTeam[], finished: StandingInputMatch[]): ComputedStanding[] {
  const rows = new Map<string, ComputedStanding & { formList: string[] }>();
  for (const t of teams) rows.set(t.id, {
    rank: 0, teamId: t.id, teamExternalId: t.externalRef ?? null, name: t.name, logoUrl: t.logoUrl ?? null,
    points: 0, played: 0, win: 0, draw: 0, lose: 0, goalsFor: 0, goalsAgainst: 0, goalsDiff: 0,
    form: null, formList: [],
  });
  const ordered = [...finished].sort((a, b) =>
    new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime());
  for (const m of ordered) {
    if (m.homeScore == null || m.awayScore == null) continue;
    const h = rows.get(m.homeTeamId), a = rows.get(m.awayTeamId);
    if (!h || !a) continue;
    h.played++; a.played++;
    h.goalsFor += m.homeScore; h.goalsAgainst += m.awayScore;
    a.goalsFor += m.awayScore; a.goalsAgainst += m.homeScore;
    if (m.homeScore > m.awayScore) { h.win++; a.lose++; h.points += 3; h.formList.push("W"); a.formList.push("L"); }
    else if (m.homeScore < m.awayScore) { a.win++; h.lose++; a.points += 3; a.formList.push("W"); h.formList.push("L"); }
    else { h.draw++; a.draw++; h.points++; a.points++; h.formList.push("D"); a.formList.push("D"); }
  }
  const list = [...rows.values()];
  for (const r of list) { r.goalsDiff = r.goalsFor - r.goalsAgainst; r.form = r.formList.slice(-5).join("") || null; }
  list.sort((x, y) => y.points - x.points || y.goalsDiff - x.goalsDiff || y.goalsFor - x.goalsFor || x.name.localeCompare(y.name, "he"));
  return list.map(({ formList, ...r }, i) => ({ ...r, rank: i + 1 }));
}

/** 1X2 selection ("1" home, "X" draw, "2" away) vs final score. */
export function settle1X2(selection: string, homeScore: number, awayScore: number): "WIN" | "LOSE" {
  const actual = homeScore > awayScore ? "1" : homeScore < awayScore ? "2" : "X";
  return selection.trim().toUpperCase() === actual ? "WIN" : "LOSE";
}

/** Israeli season: Aug-Dec => that year, Jan-Jul => previous year. */
export function seasonForDate(d: Date = new Date()): number {
  return d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
}

const HEBREW_TEAMS: Record<string, string> = {
  "maccabi tel aviv": "מכבי תל אביב",
  "maccabi haifa": "מכבי חיפה",
  "hapoel beer sheva": "הפועל באר שבע",
  "hapoel be'er sheva": "הפועל באר שבע",
  "beitar jerusalem": "בית״ר ירושלים",
  "hapoel tel aviv": "הפועל תל אביב",
  "maccabi netanya": "מכבי נתניה",
  "hapoel haifa": "הפועל חיפה",
  "hapoel jerusalem": "הפועל ירושלים",
  "bnei sakhnin": "בני סכנין",
  "hapoel hadera": "הפועל חדרה",
  "maccabi petah tikva": "מכבי פתח תקווה",
  "hapoel petah tikva": "הפועל פתח תקווה",
  "ironi tiberias": "עירוני טבריה",
  "hapoel ironi kiryat shmona": "הפועל עירוני קריית שמונה",
  "ironi kiryat shmona": "הפועל עירוני קריית שמונה",
  "maccabi bnei raina": "מכבי בני ריינה",
  "bnei raina": "מכבי בני ריינה",
  "fc ashdod": "מ.ס. אשדוד",
  "ms ashdod": "מ.ס. אשדוד",
  "ashdod": "מ.ס. אשדוד",
  "hapoel kfar saba": "הפועל כפר סבא",
  "maccabi herzliya": "מכבי הרצליה",
  "hapoel rishon lezion": "הפועל ראשון לציון",
  "hapoel acre": "הפועל עכו",
  "hapoel akko": "הפועל עכו",
  "hapoel nazareth illit": "הפועל נוף הגליל",
  "hapoel nof hagalil": "הפועל נוף הגליל",
  "hapoel raanana": "הפועל רעננה",
  "hapoel ra'anana": "הפועל רעננה",
  "sektzia ness ziona": "סקציה נס ציונה",
  "hapoel ramat gan": "הפועל רמת גן",
  "hapoel ashkelon": "הפועל אשקלון",
  "maccabi ahi nazareth": "מכבי אחי נצרת",
  "hapoel bnei lod": "הפועל בני לוד",
};

export function hebrewTeamName(name: string): string {
  return HEBREW_TEAMS[name.trim().toLowerCase()] || name;
}

export const DEFAULT_1X2_ODDS: Record<string, number> = { "1": 2.6, X: 3.1, "2": 2.6 };

/* ------------------------------------------------------------------ */
/* Extra auto-settled markets (Stage 3).                               */
/* Odds are sensible defaults stored per Market row: the admin can     */
/* change them and re-sync NEVER overwrites an existing market.        */
/* All settle purely from the final score; postponed/cancelled void.   */
/* ------------------------------------------------------------------ */

export const MARKET_TYPES = ["1X2", "OVER_UNDER", "BTTS", "DOUBLE_CHANCE", "EXACT_SCORE"] as const;
export type MarketType = (typeof MARKET_TYPES)[number];

export interface DefaultMarket { type: MarketType; selection: string; odds: number }

const EXACT_SCORE_ODDS: Record<string, number> = {
  "0-0": 9, "1-0": 7, "0-1": 7, "1-1": 6, "2-0": 10, "0-2": 10,
  "2-1": 9, "1-2": 9, "2-2": 13, "3-0": 16, "0-3": 16, "3-1": 15, "1-3": 15,
};

/** Every market auto-created on sync for a SCHEDULED match (23 rows). */
export const DEFAULT_MARKETS: DefaultMarket[] = [
  ...["1", "X", "2"].map((selection) => ({ type: "1X2" as const, selection, odds: DEFAULT_1X2_ODDS[selection] })),
  { type: "OVER_UNDER", selection: "OVER_2.5", odds: 1.9 },
  { type: "OVER_UNDER", selection: "UNDER_2.5", odds: 1.9 },
  { type: "BTTS", selection: "YES", odds: 1.85 },
  { type: "BTTS", selection: "NO", odds: 1.85 },
  { type: "DOUBLE_CHANCE", selection: "1X", odds: 1.32 },
  { type: "DOUBLE_CHANCE", selection: "12", odds: 1.24 },
  { type: "DOUBLE_CHANCE", selection: "X2", odds: 1.32 },
  ...Object.entries(EXACT_SCORE_ODDS).map(([selection, odds]) => ({ type: "EXACT_SCORE" as const, selection, odds })),
];

export const MARKET_LABEL_HE: Record<string, string> = {
  "1X2": "תוצאת משחק",
  OVER_UNDER: "מעל/מתחת 2.5 שערים",
  BTTS: "שתי הקבוצות יבקיעו",
  DOUBLE_CHANCE: "סיכוי כפול",
  EXACT_SCORE: "תוצאה מדויקת",
  FIRST_GOAL: "שער ראשון", CORNERS: "קרנות", CARDS: "כרטיסים",
};

/** Hebrew label for one selection; team names used where they help. */
export function selectionLabelHe(type: string, selection: string, homeName = "בית", awayName = "חוץ"): string {
  const sel = (selection || "").trim();
  switch (type) {
    case "1X2": return sel === "1" ? homeName : sel === "2" ? awayName : sel.toUpperCase() === "X" ? "תיקו" : sel;
    case "OVER_UNDER":
      if (/^over/i.test(sel)) return "מעל 2.5 שערים";
      if (/^under/i.test(sel)) return "מתחת 2.5 שערים";
      return sel;
    case "BTTS":
      if (/^(yes|y)$/i.test(sel)) return "כן — שתיהן יבקיעו";
      if (/^(no|n)$/i.test(sel)) return "לא — לפחות אחת לא תבקיע";
      return sel;
    case "DOUBLE_CHANCE":
      if (sel === "1X") return `${homeName} או תיקו`;
      if (sel === "12") return `${homeName} או ${awayName}`;
      if (sel === "X2") return `תיקו או ${awayName}`;
      return sel;
    case "EXACT_SCORE": return sel.replace("-", "–");
    default: return sel;
  }
}

/**
 * Settle one selection from the final score.
 * Returns null for an unknown market type/selection — those stay OPEN for
 * manual admin settlement instead of being guessed.
 */
export function settleSelection(type: string, selection: string, homeScore: number, awayScore: number): "WIN" | "LOSE" | null {
  const sel = (selection || "").trim();
  const total = homeScore + awayScore;
  switch (type) {
    case "1X2":
      return ["1", "X", "2"].includes(sel.toUpperCase()) ? settle1X2(sel, homeScore, awayScore) : null;
    case "OVER_UNDER": {
      const m = sel.match(/^(over|under)[_ ]?(\d+(?:\.\d+)?)$/i);
      if (!m) return null;
      const line = parseFloat(m[2]);
      const over = total > line;
      return (m[1].toLowerCase() === "over") === over ? "WIN" : "LOSE";
    }
    case "BTTS": {
      if (!/^(yes|no|y|n)$/i.test(sel)) return null;
      const both = homeScore > 0 && awayScore > 0;
      return (/^(yes|y)$/i.test(sel)) === both ? "WIN" : "LOSE";
    }
    case "DOUBLE_CHANCE": {
      const actual = homeScore > awayScore ? "1" : homeScore < awayScore ? "2" : "X";
      if (!["1X", "12", "X2"].includes(sel.toUpperCase())) return null;
      return sel.toUpperCase().includes(actual) ? "WIN" : "LOSE";
    }
    case "EXACT_SCORE": {
      const m = sel.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
      if (!m) return null;
      return parseInt(m[1], 10) === homeScore && parseInt(m[2], 10) === awayScore ? "WIN" : "LOSE";
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Match-center shapes (PitchAPI OpenAPI, verified 2026-12-31):        */
/*  GET /v1/matches/{id}/lineups -> Lineups {home,away: LineupSide    */
/*    {formation, confirmed, lineup_type?, coach?, starters, subs},   */
/*    home_team, away_team: TeamRef}                                   */
/*  GET /v1/matches/{id}/events  -> Events {events: Event             */
/*    {event_type, minute, minute_added, period, is_own_goal,         */
/*     is_penalty, player?, sub_in_player?, team_id?, score_home?}}    */
/*  GET /v1/matches/{id}/stats   -> MatchStats {periods:              */
/*    [{period, groups: [{group_name, items: [{title,key,home,away,   */
/*     format_type}]}]}]}                                              */
/*  GET /v1/matches/{id}/h2h     -> H2H {home_wins, draws, away_wins, */
/*    total_matches, recent_matches: [{home, away, score_home,        */
/*     score_away, time_utc, finished}]}                               */
/* Normalizers below are defensive: anything unexpected -> null/empty */
/* so the UI can show an honest "לא זמין" instead of crashing.         */
/* ------------------------------------------------------------------ */

export interface CenterPlayer { name: string; shirt: string | null; captain: boolean }
export interface CenterLineupSide {
  teamName: string; formation: string | null; confirmed: boolean; predicted: boolean;
  coach: string | null; starters: CenterPlayer[]; subs: CenterPlayer[];
}
export interface CenterEvent {
  minute: number; added: number; period: string | null; type: string; typeHe: string;
  player: string | null; subIn: string | null; side: "home" | "away" | null;
  scoreHome: number | null; scoreAway: number | null; ownGoal: boolean; penalty: boolean;
}
export interface CenterStatItem { key: string; title: string; home: string; away: string }
export interface CenterStatPeriod { period: string; groups: { name: string; items: CenterStatItem[] }[] }
export interface CenterH2H {
  homeWins: number; draws: number; awayWins: number; total: number;
  recent: { homeName: string; awayName: string; scoreHome: number | null; scoreAway: number | null; timeUtc: string | null; finished: boolean }[];
}

const str = (v: any): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: any): number | null => (typeof v === "number" && isFinite(v) ? v : null);
const arr = (v: any): any[] => (Array.isArray(v) ? v : []);

function centerPlayer(p: any): CenterPlayer | null {
  const name = str(p?.name);
  if (!name) return null;
  const shirt = p?.shirt_number != null && String(p.shirt_number).trim() ? String(p.shirt_number) : null;
  return { name, shirt, captain: !!p?.is_captain };
}

function centerSide(side: any, team: any): CenterLineupSide | null {
  if (!side || typeof side !== "object") return null;
  const starters = arr(side.starters).map(centerPlayer).filter(Boolean) as CenterPlayer[];
  const subs = arr(side.subs).map(centerPlayer).filter(Boolean) as CenterPlayer[];
  if (!starters.length && !subs.length) return null;
  return {
    teamName: hebrewTeamName(str(team?.name) || ""),
    formation: str(side.formation),
    confirmed: !!side.confirmed,
    predicted: side.lineup_type === "predicted" || !side.confirmed,
    coach: str(side.coach?.name),
    starters, subs,
  };
}

export function normalizeLineups(raw: any): { home: CenterLineupSide; away: CenterLineupSide } | null {
  const home = centerSide(raw?.home, raw?.home_team);
  const away = centerSide(raw?.away, raw?.away_team);
  return home && away ? { home, away } : null;
}

export const EVENT_TYPE_HE: Record<string, string> = {
  goal: "שער", own_goal: "שער עצמי", penalty: "פנדל", penalty_goal: "שער מפנדל",
  penalty_missed: "פנדל שהוחמץ", yellow_card: "כרטיס צהוב", red_card: "כרטיס אדום",
  second_yellow: "צהוב שני", substitution: "חילוף", var: "בדיקת VAR",
};

export function normalizeEvents(raw: any, homeTeamRef?: string | null, awayTeamRef?: string | null): CenterEvent[] | null {
  if (!raw || !Array.isArray(raw.events)) return null;
  const out: CenterEvent[] = [];
  for (const e of raw.events) {
    const type = str(e?.event_type) || str(e?.type);
    const minute = num(e?.minute);
    if (!type || minute == null) continue;
    const teamId = str(e?.team_id);
    out.push({
      minute, added: num(e?.minute_added) ?? num(e?.added) ?? 0,
      period: str(e?.period), type,
      typeHe: EVENT_TYPE_HE[type.toLowerCase()] || type,
      player: str(e?.player?.name), subIn: str(e?.sub_in_player?.name) || str(e?.player_in?.name),
      side: teamId && homeTeamRef && teamId === homeTeamRef ? "home"
        : teamId && awayTeamRef && teamId === awayTeamRef ? "away" : null,
      scoreHome: num(e?.score_home), scoreAway: num(e?.score_away),
      ownGoal: !!e?.is_own_goal, penalty: !!e?.is_penalty,
    });
  }
  return out.sort((a, b) => a.minute - b.minute || a.added - b.added);
}

const STAT_TITLE_HE: Record<string, string> = {
  possession: "החזקת כדור", ball_possession: "החזקת כדור",
  shots: "בעיטות", total_shots: "בעיטות", shots_on_target: "בעיטות למסגרת",
  shots_off_target: "בעיטות החוצה", blocked_shots: "בעיטות שנחסמו",
  corners: "קרנות", corner_kicks: "קרנות", fouls: "עבירות",
  offsides: "נבדלים", yellow_cards: "כרטיסים צהובים", red_cards: "כרטיסים אדומים",
  passes: "מסירות", accurate_passes: "מסירות מדויקות", pass_accuracy: "דיוק מסירות",
  saves: "הצלות שוער", tackles: "תיקולים", xg: "שערים צפויים (xG)",
  expected_goals: "שערים צפויים (xG)", big_chances: "מצבים גדולים",
};

export function normalizeStats(raw: any): CenterStatPeriod[] | null {
  if (!raw || !Array.isArray(raw.periods)) return null;
  const periods: CenterStatPeriod[] = [];
  for (const p of raw.periods) {
    const groups = arr(p?.groups).map((g: any) => ({
      name: str(g?.group_name) || "",
      items: arr(g?.items).flatMap((i: any): CenterStatItem[] => {
        const key = str(i?.key) || "";
        const title = STAT_TITLE_HE[key.toLowerCase()] || str(i?.title);
        if (!title || i?.home == null || i?.away == null) return [];
        return [{ key, title, home: String(i.home), away: String(i.away) }];
      }),
    })).filter((g) => g.items.length);
    if (groups.length) periods.push({ period: str(p?.period) || "", groups });
  }
  return periods.length ? periods : null;
}

export function normalizeH2H(raw: any): CenterH2H | null {
  if (!raw || typeof raw !== "object" || num(raw.total_matches) == null) return null;
  return {
    homeWins: num(raw.home_wins) ?? 0, draws: num(raw.draws) ?? 0,
    awayWins: num(raw.away_wins) ?? 0, total: num(raw.total_matches) ?? 0,
    recent: arr(raw.recent_matches).flatMap((m: any) => {
      const homeName = str(m?.home?.name), awayName = str(m?.away?.name);
      if (!homeName || !awayName) return [];
      return [{
        homeName: hebrewTeamName(homeName), awayName: hebrewTeamName(awayName),
        scoreHome: num(m?.score_home), scoreAway: num(m?.score_away),
        timeUtc: str(m?.time_utc), finished: !!m?.finished,
      }];
    }),
  };
}

/** Find Ligat HaAl in the league list: Israeli + top-flight name. Exported for tests. */
export function pickLigatHaAl(leagues: any[]): any | null {
  const norm = (s: string) => (s || "").toLowerCase().replace(/['’]/g, "");
  const israeli = (leagues || []).filter((l) =>
    ["il", "isr", "israel"].includes(norm(l.country_code || "")) || norm(l.name).includes("israel"));
  const score = (l: any) => {
    const n = norm(l.name);
    let s = 0;
    if (n.includes("ligat haal") || n.includes("ligat ha al")) s += 10;
    if (n.includes("premier league")) s += 6;
    if (n.includes("israel")) s += 3;
    if (n.includes("liga leumit") || n.includes("leumit") || n.includes("second") || n.includes("cup") || n.includes("youth") || n.includes("women")) s -= 8;
    if (l.is_free) s += 1;
    return s;
  };
  const ranked = israeli.map((l) => ({ l, s: score(l) })).sort((a, b) => b.s - a.s);
  return ranked.length && ranked[0].s > 0 ? ranked[0].l : null;
}

