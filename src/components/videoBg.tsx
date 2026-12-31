"use client";
import { useEffect, useRef, useState } from "react";
import { appPath } from "./api";

/**
 * Full-screen muted looping video background with dark overlay.
 * - Poster shows instantly (login stays fast); video preloads metadata only
 *   and starts after mount, so it never blocks the form/CAPTCHA.
 * - prefers-reduced-motion or Save-Data: poster only, no video download.
 * - Pauses when the tab is hidden. pointer-events:none, aria-hidden.
 * Paths go through appPath() so the GitHub Pages basePath works too.
 */
export function VideoBackground({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as any).connection?.saveData === true;
    if (reduced || saveData) return;
    setPlay(true);
    const onVis = () => {
      const v = ref.current; if (!v) return;
      if (document.hidden) v.pause(); else v.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div className="video-bg" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={appPath(poster)} alt="" />
      {play && (
        <video ref={ref} src={appPath(src)} poster={appPath(poster)}
          autoPlay muted loop playsInline preload="metadata"
          disablePictureInPicture />
      )}
      <div className="video-bg-overlay" />
    </div>
  );
}

export const AuthVideoBackground = () => (
  <VideoBackground src="/videos/login-bg.mp4" poster="/videos/login-bg-poster.jpg" />
);
export const HomeVideoBackground = () => (
  <VideoBackground src="/videos/home-bg.mp4" poster="/videos/home-bg-poster.jpg" />
);
