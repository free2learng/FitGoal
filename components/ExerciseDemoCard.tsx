"use client";

import { useState } from "react";
import { Dumbbell, ExternalLink, Target, TriangleAlert } from "lucide-react";
import { ExerciseMotionVisual } from "@/components/ExerciseMotionVisual";
import { NativeVideoPlayer } from "@/components/NativeVideoPlayer";
import { safeHttpUrl } from "@/lib/safe-url";

type ExerciseDemoCardProps = {
  exerciseName: string;
  videoUrl: string;
  animationUrl?: string;
  targetMuscles: string[];
  instructions: string[];
  commonMistakes: string[];
  beginnerTips: string[];
};

function isDirectVideo(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function ExerciseDemoCard({
  exerciseName,
  videoUrl,
  animationUrl,
  targetMuscles,
  instructions,
  commonMistakes,
  beginnerTips
}: ExerciseDemoCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeVideo = safeHttpUrl(videoUrl);
  const safeAnimation = safeHttpUrl(animationUrl);
  const hasDirectVideo = Boolean(safeVideo && isDirectVideo(safeVideo));

  return (
    <article className="rounded-[26px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-sm dark:border-white/10 dark:bg-fit-darkElevated">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-fit-success/20 text-fit-text dark:text-fit-success">
          <Dumbbell size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-black text-fit-text dark:text-white">{exerciseName}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {targetMuscles.map((muscle) => (
              <span key={muscle} className="rounded-full bg-fit-muted px-2.5 py-1 text-xs font-bold text-fit-mutedText dark:bg-white/10 dark:text-white/75">
                {muscle}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-[22px]">
        {hasDirectVideo && safeVideo ? (
          <div className="h-56 w-full">
            <NativeVideoPlayer videoUrl={safeVideo} externalUrl={safeVideo} title={exerciseName} />
          </div>
        ) : safeAnimation && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeAnimation}
            alt={`${exerciseName} demonstration`}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-44 w-full rounded-[20px] object-cover"
          />
        ) : (
          <ExerciseMotionVisual exerciseName={exerciseName} targetMuscles={targetMuscles} />
        )}
      </div>

      {safeVideo && !hasDirectVideo && (
        <a
          href={safeVideo}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[18px] bg-fit-text text-sm font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg"
        >
          Search form demos <ExternalLink size={16} />
        </a>
      )}

      <div className="mt-4 grid gap-2.5">
        <InfoBlock icon={<Target size={16} />} title="How to do it" items={instructions} />
        <InfoBlock icon={<TriangleAlert size={16} />} title="Common mistakes" items={commonMistakes} tone="warning" />
        <InfoBlock title="Beginner tips" items={beginnerTips} tone="tip" />
      </div>
    </article>
  );
}

function InfoBlock({ icon, title, items, tone = "default" }: { icon?: React.ReactNode; title: string; items: string[]; tone?: "default" | "warning" | "tip" }) {
  if (!items.length) return null;
  const styles =
    tone === "warning"
      ? "bg-fit-warning/15 text-fit-text dark:bg-fit-warning/10 dark:text-white/90"
      : tone === "tip"
        ? "bg-fit-secondary/12 text-fit-text dark:bg-fit-secondary/10 dark:text-white/90"
        : "bg-fit-muted text-fit-text dark:bg-white/5 dark:text-white/85";

  return (
    <div className={`rounded-[18px] p-3 ${styles}`}>
      <p className="flex items-center gap-2 text-sm font-black text-fit-text dark:text-white">
        {icon}
        {title}
      </p>
      <ul className="mt-1.5 space-y-1 text-sm font-medium leading-5 text-fit-mutedText dark:text-white/75">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
