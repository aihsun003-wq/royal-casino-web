/** API client. Same-site by default; in the static GitHub Pages build
 * NEXT_PUBLIC_API_BASE points at the private Render backend and the
 * session cookie rides along (credentials: include). No data/secrets here. */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "").replace(/\/$/, "");
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
export const apiUrl = (path: string) => API_BASE + path;
export const appPath = (path: string) => BASE_PATH + path;
const inflight = new Map<string, Promise<any>>();
export async function api(path: string, body?: unknown) {
  if (body === undefined) { // dedupe identical concurrent GETs (fast clicking)
    const hit = inflight.get(path);
    if (hit) return hit;
    const p = doApi(path).finally(() => inflight.delete(path));
    inflight.set(path, p);
    return p;
  }
  return doApi(path, body);
}
async function doApi(path: string, body?: unknown) {
  const res = await fetch(apiUrl(path), {
    credentials: "include",
    ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e: any = new Error(data.error || `שגיאה ${res.status}`); e.data = data; throw e; }
  return data;
}
export const idem = () => `web:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`;
