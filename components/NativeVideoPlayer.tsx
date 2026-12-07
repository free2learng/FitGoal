"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { safeHttpUrl } from "@/lib/safe-url";

function isNativeVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function NativeVideoPlayer({ videoUrl, externalUrl: rawExternalUrl, posterUrl, title }: { videoUrl?: string; externalUrl?: string; posterUrl?: string; title: string }) {
  const externalUrl = safeHttpUrl(rawExternalUrl);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(Boolean(videoUrl));
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const [inView, setInView] = useState(false);
  const [progress, setProgress] = useState(0);
  const playable = Boolean(videoUrl && isNativeVideoUrl(videoUrl));

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playable) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const active = entry.isIntersecting && entry.intersectionRatio >= 0.62;
        setInView(active);
        // People who ask their phone for less motion get clips that wait for a tap instead of autoplaying.
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (active && !reduceMotion) {
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: [0, 0.35, 0.62, 0.85] }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [playable]);

  async function togglePlay() {
    const video = videoRef.current;
    if (!video || !playable) return;
    if (video.paused) {
      await video.play().catch(() => undefined);
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video || !playable) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function handleVideoTap() {
    if (!playable) return;
    if (muted) {
      toggleMute();
      return;
    }
    void togglePlay();
  }

  if (!playable) {
    return (
      <div className="relative h-full overflow-hidden rounded-[28px] bg-fit-text text-white">
        {posterUrl && <div className="absolute inset-0 bg-cover bg-center opacity-55" style={{ backgroundImage: `url(${posterUrl})` }} />}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/80" />
        <div className="relative grid h-full place-items-center p-6 text-center">
          <div>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/15">
              <Play size={20} fill="currentColor" />
            </span>
            <p className="mt-4 text-lg font-black">Video coming soon</p>
            <p className="mt-2 text-xs font-bold leading-5 text-white/65">A FitGoal demo for this is being made.</p>
            {externalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noreferrer"
                className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-black text-fit-ink transition-transform active:scale-95"
              >
                Watch elsewhere <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full overflow-hidden rounded-[28px] bg-black text-white">
      {loading && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-fit-text text-xs font-black text-white/70">
          Loading video...
        </div>
      )}
      <button type="button" onClick={handleVideoTap} className="absolute inset-0 z-[2]" aria-label={muted ? `Unmute ${title}` : paused ? `Play ${title}` : `Pause ${title}`}>
        <span className="sr-only">{muted ? "Unmute" : paused ? "Play" : "Pause"}</span>
      </button>
      <video
        ref={videoRef}
        src={videoUrl}
        poster={posterUrl}
        className="h-full w-full object-cover"
        muted={muted}
        playsInline
        loop
        preload="metadata"
        onCanPlay={() => setLoading(false)}
        onLoadedData={() => setLoading(false)}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(event) => {
          const { currentTime, duration } = event.currentTarget;
          setProgress(duration ? currentTime / duration : 0);
        }}
      />
      {/* Thin bar along the bottom showing how far through the clip you are. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-1 bg-white/20" aria-hidden="true">
        <div className="h-full bg-white" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      {(paused || !inView) && (
        <div className="pointer-events-none absolute inset-0 z-[3] grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-black/35 backdrop-blur">
            <Play size={24} fill="currentColor" />
          </span>
        </div>
      )}
      <button
        type="button"
        onClick={togglePlay}
        className="absolute left-3 top-3 z-[4] grid h-10 w-10 place-items-center rounded-full bg-black/35 backdrop-blur transition-transform active:scale-95"
        aria-label={paused ? "Play video" : "Pause video"}
      >
        {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
      </button>
      <button
        type="button"
        onClick={toggleMute}
        className="absolute right-3 top-3 z-[4] grid h-10 w-10 place-items-center rounded-full bg-black/35 backdrop-blur transition-transform active:scale-95"
        aria-label={muted ? "Unmute video" : "Mute video"}
      >
        {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
      </button>
    </div>
  );
}
