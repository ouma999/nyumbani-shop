"use client";

import { useEffect, useRef } from "react";

// Plays silently on loop like a moving photo. Stays paused for people who
// have "reduce motion" turned on in their device settings.
export function StoryVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.pause();
    else v.play().catch(() => {});
  }, []);
  return (
    <video ref={ref} className="story-video" src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} />
  );
}
