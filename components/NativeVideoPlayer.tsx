"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { safeHttpUrl } from "@/lib/safe-url";

function isNativeVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

function safeMediaUrl(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return safeHttpUrl(value);
}

function formatSeconds(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = String(whole % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function NativeVideoPlayer({
  videoUrl: rawVideoUrl,
  externalUrl: rawExternalUrl,
  posterUrl: rawPosterUrl,
  title,
  active,
  shouldLoad = true
}: {
  videoUrl?: string;
  externalUrl?: string;
  posterUrl?: string;
  title: string;
  active?: boolean;
  shouldLoad?: boolean;
}) {
  const videoUrl = safeMediaUrl(rawVideoUrl);
  const externalUrl = safeHttpUrl(rawExternalUrl);
  const posterUrl = safeMediaUrl(rawPosterUrl);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const playable = Boolean(videoUrl && isNativeVideoUrl(videoUrl));
  const [loading, setLoading] = useState(Boolean(playable && shouldLoad));
  const [buffering, setBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const [observedInView, setObservedInView] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [retryKey, setRetryKey] = useState(0);

  const inView = active !== undefined ? active : observedInView;

  useEffect(() => {
    setPosterError(false);
  }, [posterUrl]);

  useEffect(() => {
    if (!playable || !shouldLoad || hasError) {
      setLoading(false);
      return;
    }
    setLoading(true);
  }, [playable, shouldLoad, hasError, retryKey, videoUrl]);

  // When active is not controlled by a parent feed, use IntersectionObserver.
  useEffect(() => {
    if (active !== undefined) return;
    const video = videoRef.current;
    if (!video || !playable || !shouldLoad) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setObservedInView(entry.isIntersecting && entry.intersectionRatio >= 0.62);
      },
      { threshold: [0, 0.35, 0.62, 0.85] }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [active, playable, shouldLoad]);

  // Play/pause cleanly based on active visibility and reduced-motion preference.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playable || !shouldLoad || hasError) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (inView && !reduceMotion) {
      video.play().catch(() => {
        setPaused(true);
      });
    } else {
      video.pause();
    }
  }, [inView, playable, shouldLoad, hasError, retryKey]);

  async function togglePlay() {
    const video = videoRef.current;
    if (!video || !playable || hasError) return;
    if (video.paused) {
      try {
        await video.play();
        setPaused(false);
      } catch {
        setPaused(true);
      }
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

  function handleSeek(nextTime: number) {
    const video = videoRef.current;
    if (!video || !playable) return;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  async function toggleFullscreen() {
    const container = containerRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!container && !video) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (container?.requestFullscreen) {
        await container.requestFullscreen();
        return;
      }
      video?.webkitEnterFullscreen?.();
    } catch {
      video?.webkitEnterFullscreen?.();
    }
  }

  function retry() {
    setHasError(false);
    setBuffering(false);
    setLoading(true);
    setRetryKey((prev) => prev + 1);
  }

  if (!playable) {
    return (
      <div className="relative h-full overflow-hidden rounded-[28px] bg-fit-text text-white">
        {posterUrl && !posterError && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setPosterError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 to-black/85" />
        <div className="relative grid h-full place-items-center p-6 text-center">
          <div>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/15">
              <Play size={20} fill="currentColor" />
            </span>
            <p className="mt-4 text-lg font-black">Video coming soon</p>
            <p className="mt-2 text-xs font-bold leading-5 text-white/70">A FitGoal demo for this is being prepared.</p>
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

  const progressPercent = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div ref={containerRef} className="relative h-full overflow-hidden rounded-[28px] bg-black text-white">
      {!shouldLoad && posterUrl && !posterError && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={() => setPosterError(true)}
          className="h-full w-full object-cover"
        />
      )}

      {shouldLoad && !hasError && (
        <>
          <button
            type="button"
            onClick={() => void togglePlay()}
            className="absolute inset-0 z-[2]"
            aria-label={paused ? `Play ${title}` : `Pause ${title}`}
          >
            <span className="sr-only">{paused ? "Play" : "Pause"}</span>
          </button>

          <video
            key={`${videoUrl}-${retryKey}`}
            ref={videoRef}
            src={videoUrl ?? undefined}
            poster={posterUrl ?? undefined}
            className="h-full w-full object-cover"
            muted={muted}
            playsInline
            loop
            preload={inView ? "auto" : "metadata"}
            onLoadStart={() => setLoading(true)}
            onCanPlay={() => {
              setLoading(false);
              setBuffering(false);
            }}
            onLoadedData={() => {
              setLoading(false);
              setBuffering(false);
            }}
            onLoadedMetadata={(event) => {
              setDuration(event.currentTarget.duration || 0);
            }}
            onDurationChange={(event) => {
              setDuration(event.currentTarget.duration || 0);
            }}
            onWaiting={() => setBuffering(true)}
            onPlaying={() => {
              setLoading(false);
              setBuffering(false);
              setPaused(false);
            }}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
            onError={() => {
              setLoading(false);
              setBuffering(false);
              setHasError(true);
            }}
            onTimeUpdate={(event) => {
              setCurrentTime(event.currentTarget.currentTime);
            }}
          />
        </>
      )}

      {shouldLoad && (loading || buffering) && !hasError && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/45">
          <div className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-xs font-black text-white">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span>{loading ? "Loading video..." : "Buffering..."}</span>
          </div>
        </div>
      )}

      {hasError && (
        <div className="relative z-20 grid h-full place-items-center bg-fit-text p-6 text-center">
          <div>
            <p className="text-base font-black">Could not load this clip</p>
            <p className="mt-1 text-xs font-semibold text-white/70">Check your connection or try another device format.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-black text-fit-ink transition-transform active:scale-95"
              >
                <RotateCcw size={14} /> Retry
              </button>
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-black text-white transition-transform active:scale-95"
                >
                  Open link <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {shouldLoad && !hasError && paused && !loading && (
        <div className="pointer-events-none absolute inset-0 z-[3] grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-black/45 text-white shadow-lg">
            <Play size={24} fill="currentColor" />
          </span>
        </div>
      )}

      {shouldLoad && !hasError && (
        <>
          <div className="absolute right-3 top-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-[11px] font-black text-white backdrop-blur-sm transition-transform active:scale-95"
              aria-label={muted ? "Unmute video" : "Mute video"}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              <span>{muted ? "Sound off" : "Sound on"}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-transform active:scale-95"
              aria-label={`Fullscreen ${title}`}
            >
              <Maximize2 size={15} />
            </button>
          </div>

          <div
            className="absolute inset-x-3 bottom-2.5 z-20 flex items-center gap-2.5 rounded-full bg-black/50 px-3 py-1.5 backdrop-blur-sm"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => void togglePlay()}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 text-white transition-transform active:scale-95"
              aria-label={paused ? "Play video" : "Pause video"}
            >
              {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
            <div className="relative flex flex-1 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white" style={{ width: `${progressPercent}%` }} />
              </div>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={duration > 0 ? currentTime : 0}
                disabled={duration <= 0}
                onChange={(event) => handleSeek(Number(event.target.value))}
                aria-label={`Seek ${title}`}
                className="absolute inset-0 h-6 w-full cursor-pointer opacity-0"
              />
            </div>
            <span className="shrink-0 tabular-nums text-[10px] font-bold text-white/85">
              {formatSeconds(currentTime)}{duration > 0 ? ` / ${formatSeconds(duration)}` : ""}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
