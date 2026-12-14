"use client";

import { Activity } from "lucide-react";

type MotionPattern = "squat" | "plank" | "pushup" | "bridge" | "cardio" | "lunge" | "general";

function detectPattern(name: string): MotionPattern {
  const lower = name.toLowerCase();
  if (lower.includes("squat") || lower.includes("wall sit")) return "squat";
  if (lower.includes("lunge")) return "lunge";
  if (lower.includes("plank") || lower.includes("dead bug") || lower.includes("bird dog") || lower.includes("crunch") || lower.includes("leg raise") || lower.includes("russian")) return "plank";
  if (lower.includes("push-up") || lower.includes("push up") || lower.includes("press") || lower.includes("dip")) return "pushup";
  if (lower.includes("bridge") || lower.includes("thrust")) return "bridge";
  if (lower.includes("jack") || lower.includes("knees") || lower.includes("climber") || lower.includes("burpee")) return "cardio";
  return "general";
}

const cueByPattern: Record<MotionPattern, string> = {
  squat: "Hips sit back · Heels stay grounded",
  lunge: "Tall chest · Front heel heavy",
  plank: "Ribs tucked · Straight, steady line",
  pushup: "Brace core · Elbows angled ~45°",
  bridge: "Drive through heels · Squeeze glutes",
  cardio: "Light landings · Steady breathing",
  general: "Smooth tempo · Full control"
};

export function ExerciseMotionVisual({ exerciseName, targetMuscles = [] }: { exerciseName: string; targetMuscles?: string[] }) {
  const pattern = detectPattern(exerciseName);

  return (
    <div className="relative flex h-44 w-full flex-col items-center justify-center overflow-hidden rounded-[20px] border border-fit-border bg-gradient-to-br from-fit-primary/10 via-fit-surfaceElevated to-fit-secondary/10 p-4 dark:border-white/10 dark:from-fit-primary/20 dark:via-fit-darkElevated dark:to-fit-secondary/15">
      <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-fit-surface px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-fit-primary shadow-sm dark:bg-white/10 dark:text-fit-accent">
        <Activity size={12} /> Form guide
      </div>

      {targetMuscles[0] && (
        <span className="absolute right-3 top-3 rounded-full bg-fit-muted px-2.5 py-1 text-[10px] font-black text-fit-mutedText dark:bg-white/10 dark:text-white/70">
          {targetMuscles[0]}
        </span>
      )}

      <div className="mt-2 flex h-24 w-28 items-center justify-center">
        <PatternSvg pattern={pattern} />
      </div>

      <p className="mt-1 text-center text-xs font-black text-fit-text dark:text-white">{cueByPattern[pattern]}</p>
    </div>
  );
}

function PatternSvg({ pattern }: { pattern: MotionPattern }) {
  if (pattern === "plank") {
    return (
      <svg viewBox="0 0 140 80" className="h-full w-full text-fit-primary dark:text-fit-accent" aria-hidden="true">
        <line x1="12" y1="64" x2="128" y2="64" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
        <g className="origin-center animate-pulse">
          <circle cx="106" cy="30" r="8" fill="currentColor" />
          <line x1="98" y1="36" x2="36" y2="48" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
          <line x1="94" y1="39" x2="94" y2="62" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          <line x1="36" y1="48" x2="24" y2="62" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (pattern === "bridge") {
    return (
      <svg viewBox="0 0 140 80" className="h-full w-full text-fit-primary dark:text-fit-accent" aria-hidden="true">
        <line x1="12" y1="64" x2="128" y2="64" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
        <g className="animate-pulse">
          <circle cx="28" cy="54" r="7" fill="currentColor" />
          <path d="M36 58 L70 34 L98 44 L106 62" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    );
  }

  if (pattern === "pushup") {
    return (
      <svg viewBox="0 0 140 80" className="h-full w-full text-fit-primary dark:text-fit-accent" aria-hidden="true">
        <line x1="12" y1="64" x2="128" y2="64" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
        <g className="animate-bounce" style={{ animationDuration: "2s" }}>
          <circle cx="104" cy="24" r="8" fill="currentColor" />
          <line x1="96" y1="30" x2="30" y2="54" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
          <line x1="92" y1="33" x2="92" y2="62" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (pattern === "cardio") {
    return (
      <svg viewBox="0 0 140 80" className="h-full w-full text-fit-secondary" aria-hidden="true">
        <line x1="12" y1="66" x2="128" y2="66" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
        <g className="animate-bounce" style={{ animationDuration: "1.2s" }}>
          <circle cx="70" cy="18" r="8" fill="currentColor" />
          <line x1="70" y1="28" x2="70" y2="48" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
          <path d="M44 26 L70 34 L96 26" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M54 64 L70 48 L86 64" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // Squat, lunge, and general controlled strength form guide
  return (
    <svg viewBox="0 0 140 80" className="h-full w-full text-fit-primary dark:text-fit-accent" aria-hidden="true">
      <line x1="20" y1="66" x2="120" y2="66" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
      <g className="animate-pulse" style={{ animationDuration: "1.8s" }}>
        <circle cx="74" cy="18" r="8" fill="currentColor" />
        <path d="M72 28 L56 46 L82 48 L74 64" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="68" y1="34" x2="94" y2="34" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
