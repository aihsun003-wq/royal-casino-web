"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api, appPath } from "./api";
import { isPublicPage } from "@/lib/authGate";
import { Splash } from "./splash";
/** Static-frontend auth gate: visual layer only — the private backend API
 * is the real authority (401/403). Guests go to /login, logged-in users
 * hitting /login|/register go home. */
export function ClientGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const [state, setState] = useState<"checking" | "in" | "out">("checking");
  useEffect(() => {
    let live = true;
    api("/api/auth/me").then(() => live && setState("in")).catch(() => live && setState("out"));
    return () => { live = false; };
  }, [pathname]);
  useEffect(() => {
    if (state === "out" && !isPublicPage(pathname)) location.replace(appPath("/login"));
    if (state === "in" && isPublicPage(pathname)) location.replace(appPath("/"));
  }, [state, pathname]);
  if (state === "checking") return <div className="panel empty-state"><p className="muted">טוען…</p></div>;
  if (state === "out" && !isPublicPage(pathname)) return null;
  return <>{state === "in" && <Splash />}{children}</>;
}
