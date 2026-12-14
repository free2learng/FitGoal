"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
  Volume2,
  VolumeX
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ExerciseDemoCard } from "@/components/ExerciseDemoCard";
import { PageSkeleton, ProgressRing, ToastNotification } from "@/components/PremiumUI";
import { calculateCaloriesBurned } from "@/lib/calories";
import { enrichExercise } from "@/lib/exercise-coaching";
import { estimateWorkoutCalories, todayKey, todaysWorkout, workoutPlan } from "@/lib/generators";
import { completeToday, loadState, saveWorkoutSetProgress, uncompleteToday } from "@/lib/storage";
import { workouts } from "@/lib/seed-data";
import { FitGoalState, Workout } from "@/lib/types";

type RestTimerState = {
  exerciseName: string;
  remainingSeconds: number;
  totalSeconds: number;
};

function playRestDoneChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.25);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 650);
  } catch {
    // Audio playback is optional; ignore browser restrictions silently.
  }
}

export default function WorkoutPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const studioRef = useRef<HTMLElement | null>(null);

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [state, setState] = useState<FitGoalState | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [restTimer, setRestTimer] = useState<RestTimerState | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [openQueueNotes, setOpenQueueNotes] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const today = todayKey();

  useEffect(() => {
    const saved = loadState();
    if (!saved) {
      router.replace("/onboarding");
      return;
    }
    setState(saved);
    const workoutId = params.id;
    const generatedPlan = workoutPlan(saved);
    const nextWorkout =
      workoutId === "today"
        ? todaysWorkout(saved)
        : generatedPlan.find((item) => item.id === workoutId) ??
          workouts.find((item) => item.id === workoutId) ??
          todaysWorkout(saved);
    const enriched = { ...nextWorkout, exercises: nextWorkout.exercises.map(enrichExercise) };
    setWorkout(enriched);

    const savedSets = saved.workoutSetProgress?.[today] ?? {};
    const firstIncomplete = enriched.exercises.findIndex((ex) => (savedSets[ex.name] ?? 0) < ex.sets);
    setActiveIndex(firstIncomplete >= 0 ? firstIncomplete : 0);
  }, [params.id, router, today]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!restTimer) return;
    if (restTimer.remainingSeconds <= 0) {
      if (soundEnabled) playRestDoneChime();
      if ("navigator" in window && "vibrate" in window.navigator) {
        window.navigator.vibrate?.([120, 60, 120]);
      }
      setToast(`Rest complete — ready for ${restTimer.exerciseName}`);
      setRestTimer(null);
      return;
    }

    const interval = window.setInterval(() => {
      setRestTimer((current) =>
        current ? { ...current, remainingSeconds: Math.max(0, current.remainingSeconds - 1) } : null
      );
    }, 1000);

    return () => window.clearInterval(interval);
  }, [restTimer, soundEnabled]);

  const weeklyPlan = useMemo(() => (state ? workoutPlan(state) : []), [state]);

  if (!workout || !state) {
    return (
      <AppShell>
        <PageSkeleton />
      </AppShell>
    );
  }

  // Only today's workout logs sets and completion; other days open as a preview.
  const isTodaysWorkout = workout.id === todaysWorkout(state).id;
  const completedSets = isTodaysWorkout ? state.workoutSetProgress?.[today] ?? {} : {};
  const totalSets = workout.exercises.reduce((sum, item) => sum + item.sets, 0);
  const doneSets = workout.exercises.reduce(
    (sum, item) => sum + Math.min(item.sets, completedSets[item.name] ?? 0),
    0
  );
  const progressRatio = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
  const workoutDoneToday = state.completedWorkoutDates.includes(today);

  const safeIndex = Math.min(activeIndex, Math.max(0, workout.exercises.length - 1));
  const currentExercise = workout.exercises[safeIndex];
  const currentDone = currentExercise ? Math.min(currentExercise.sets, completedSets[currentExercise.name] ?? 0) : 0;
  const currentComplete = currentExercise ? currentDone >= currentExercise.sets : false;
  const hasNextExercise = safeIndex < workout.exercises.length - 1;

  function startRestTimer(exerciseName: string, seconds: number) {
    const safeSeconds = Math.max(5, seconds);
    setRestTimer({ exerciseName, remainingSeconds: safeSeconds, totalSeconds: safeSeconds });
  }

  function updateSets(exerciseName: string, nextCount: number, maxSets: number, restSeconds: number, autoStartRest: boolean) {
    if (!state) return;
    if (!isTodaysWorkout) {
      setToast("Preview only. Open today's workout to log sets");
      return;
    }
    const clamped = Math.max(0, Math.min(maxSets, nextCount));
    const updatedMap = { ...(state.workoutSetProgress?.[today] ?? {}), [exerciseName]: clamped };
    const nextState = saveWorkoutSetProgress(state, today, updatedMap);
    setState(nextState);
    if (autoStartRest && clamped > 0 && clamped < maxSets) {
      startRestTimer(exerciseName, restSeconds);
    }
  }

  function toggleWorkoutComplete() {
    if (!state) return;
    if (!isTodaysWorkout) {
      router.push("/workouts/today");
      return;
    }
    if (workoutDoneToday) {
      setState(uncompleteToday(state));
      setToast("Workout marked incomplete");
    } else {
      setState(completeToday(state));
      setToast("Workout completed and added to today's burn!");
    }
  }

  function focusExercise(index: number) {
    setActiveIndex(index);
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const timerRatio = restTimer
    ? Math.round(((restTimer.totalSeconds - restTimer.remainingSeconds) / Math.max(1, restTimer.totalSeconds)) * 100)
    : currentExercise
      ? Math.round((currentDone / Math.max(1, currentExercise.sets)) * 100)
      : 0;

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-black text-fit-mutedText hover:text-fit-text dark:hover:text-white">
            <ArrowLeft size={18} /> Dashboard
          </Link>
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-fit-border bg-fit-surfaceElevated px-3.5 py-1.5 text-xs font-black text-fit-text shadow-sm dark:border-white/10 dark:bg-fit-darkElevated dark:text-white"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? "Timer chime on" : "Timer chime off"}</span>
          </button>
        </div>

        <header className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#121728] via-[#1c2340] to-[#112438] p-5 text-white shadow-premium sm:p-6">
          <div className="absolute -right-12 -top-14 h-40 w-40 rounded-full bg-fit-primary/30 blur-2xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-fit-accent">
                <Sparkles size={12} /> {workout.level} · {workout.goal.replace("-", " ")}
              </p>
              <h1 className="mt-3 text-[clamp(1.9rem,6vw,3.1rem)] font-black leading-[0.96] tracking-tight">{workout.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold text-white/80 sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                  <Timer size={14} /> {workout.durationMinutes} min
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                  <Flame size={14} /> {estimateWorkoutCalories(workout, state.profile.weightKg)} kcal est.
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                  {workout.focus}
                </span>
              </div>
            </div>

            <div className="w-full shrink-0 rounded-[22px] bg-white/10 p-4 backdrop-blur-sm lg:w-72">
              <div className="flex items-center justify-between text-xs font-black text-white/85">
                <span>Session progress</span>
                <span className="tabular-nums">{doneSets}/{totalSets} sets ({progressRatio}%)</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-fit-success transition-all duration-300" style={{ width: `${progressRatio}%` }} />
              </div>
              <button
                type="button"
                onClick={toggleWorkoutComplete}
                className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[16px] text-xs font-black transition-transform active:scale-95 ${
                  workoutDoneToday ? "bg-fit-success text-fit-ink" : "bg-white text-fit-ink"
                }`}
              >
                <Check size={16} />
                {!isTodaysWorkout ? "Go to today's workout" : workoutDoneToday ? "Completed today (undo)" : "Finish workout & log burn"}
              </button>
            </div>
          </div>
        </header>

        {weeklyPlan.length > 1 && (
          <div className="flex flex-wrap gap-2" role="navigation" aria-label="7-day workout switcher">
            {weeklyPlan.map((dayWorkout) => {
              const selected = dayWorkout.id === workout.id;
              return (
                <Link
                  key={dayWorkout.id}
                  href={`/workouts/${dayWorkout.id}`}
                  className={`rounded-full px-3.5 py-2 text-xs font-black transition-transform active:scale-95 ${
                    selected
                      ? "bg-fit-text text-white shadow-sm dark:bg-white dark:text-fit-bg"
                      : "border border-fit-border bg-fit-surfaceElevated text-fit-mutedText hover:text-fit-text dark:border-white/10 dark:bg-fit-darkElevated dark:text-white/70"
                  }`}
                >
                  Day {dayWorkout.day} · {dayWorkout.dayTheme ?? dayWorkout.title}
                </Link>
              );
            })}
          </div>
        )}

        {currentExercise && (
          <section
            ref={studioRef}
            aria-label="Guided workout studio"
            className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fit-border pb-4 dark:border-white/10">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-fit-primary dark:text-fit-accent">
                  Guided studio · Exercise {safeIndex + 1} of {workout.exercises.length}
                </p>
                <h2 className="mt-1 text-2xl font-black text-fit-text dark:text-white sm:text-3xl">{currentExercise.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
                  disabled={safeIndex === 0}
                  aria-label="Previous exercise"
                  className="grid h-10 w-10 place-items-center rounded-2xl bg-fit-muted text-fit-text transition active:scale-95 disabled:opacity-35 dark:bg-white/10 dark:text-white"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex(Math.min(workout.exercises.length - 1, safeIndex + 1))}
                  disabled={!hasNextExercise}
                  aria-label="Next exercise"
                  className="grid h-10 w-10 place-items-center rounded-2xl bg-fit-muted text-fit-text transition active:scale-95 disabled:opacity-35 dark:bg-white/10 dark:text-white"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.15fr_0.85fr]">
              <ExerciseDemoCard
                exerciseName={currentExercise.name}
                videoUrl={currentExercise.shortVideoTipUrl ?? currentExercise.tutorialUrl}
                targetMuscles={currentExercise.targetMuscles ?? []}
                instructions={currentExercise.instructions ?? []}
                commonMistakes={currentExercise.commonMistakes ?? []}
                beginnerTips={currentExercise.beginnerTips ?? []}
              />

              <div className="space-y-4 rounded-[26px] border border-fit-border bg-fit-muted/60 p-5 dark:border-white/10 dark:bg-white/5">
                <div className="flex flex-col items-center text-center">
                  <ProgressRing
                    value={timerRatio}
                    size={138}
                    stroke={11}
                    label={restTimer ? `${restTimer.remainingSeconds}s` : currentComplete ? "Done" : `${currentDone}/${currentExercise.sets}`}
                    sublabel={restTimer ? "resting" : "sets"}
                    tone={restTimer ? "accent" : currentComplete ? "success" : "primary"}
                  />

                  <p className="mt-3 text-sm font-black text-fit-text dark:text-white">
                    {restTimer
                      ? `Rest timer · ${restTimer.exerciseName}`
                      : `${currentExercise.sets} sets · ${currentExercise.reps} · ${currentExercise.restSeconds}s rest`}
                  </p>

                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {Array.from({ length: currentExercise.sets }).map((_, idx) => {
                      const setFilled = idx < currentDone;
                      return (
                        <span
                          key={idx}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${
                            setFilled
                              ? "bg-fit-success text-fit-ink"
                              : "bg-fit-surface text-fit-mutedText dark:bg-white/10 dark:text-white/60"
                          }`}
                        >
                          {setFilled && <Check size={12} />} Set {idx + 1}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {restTimer ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRestTimer((prev) => prev ? { ...prev, remainingSeconds: prev.remainingSeconds + 15, totalSeconds: prev.totalSeconds + 15 } : null)}
                      className="h-12 rounded-[18px] bg-fit-surface text-sm font-black text-fit-text shadow-sm transition-transform active:scale-95 dark:bg-white/10 dark:text-white"
                    >
                      +15 sec
                    </button>
                    <button
                      type="button"
                      onClick={() => setRestTimer(null)}
                      className="h-12 rounded-[18px] bg-fit-text text-sm font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg"
                    >
                      Skip rest
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {!currentComplete ? (
                      <button
                        type="button"
                        onClick={() => updateSets(currentExercise.name, currentDone + 1, currentExercise.sets, currentExercise.restSeconds, true)}
                        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[20px] bg-fit-success px-4 text-sm font-black text-fit-ink shadow-sm transition-transform active:scale-95"
                      >
                        <Check size={18} /> Complete Set {currentDone + 1}
                      </button>
                    ) : hasNextExercise ? (
                      <button
                        type="button"
                        onClick={() => setActiveIndex(safeIndex + 1)}
                        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[20px] bg-fit-primary px-4 text-sm font-black text-white shadow-sm transition-transform active:scale-95"
                      >
                        Next Exercise <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={toggleWorkoutComplete}
                        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[20px] bg-fit-success px-4 text-sm font-black text-fit-ink shadow-sm transition-transform active:scale-95"
                      >
                        <Check size={18} /> {!isTodaysWorkout ? "Go to today's workout" : workoutDoneToday ? "Workout completed!" : "Finish Workout"}
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => startRestTimer(currentExercise.name, currentExercise.restSeconds)}
                        className="flex h-11 items-center justify-center gap-1.5 rounded-[16px] bg-fit-text text-xs font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg"
                      >
                        <Play size={13} fill="currentColor" /> Rest {currentExercise.restSeconds}s
                      </button>
                      <button
                        type="button"
                        disabled={currentDone === 0}
                        onClick={() => updateSets(currentExercise.name, 0, currentExercise.sets, currentExercise.restSeconds, false)}
                        className="flex h-11 items-center justify-center gap-1.5 rounded-[16px] border border-fit-border bg-fit-surface text-xs font-black text-fit-text transition-transform active:scale-95 disabled:opacity-40 dark:border-white/10 dark:bg-white/10 dark:text-white"
                      >
                        <RotateCcw size={13} /> Reset sets
                      </button>
                    </div>
                  </div>
                )}

                {(currentExercise.breathingTips?.length || currentExercise.regression || currentExercise.progression || currentExercise.safetyNotes?.length) && (
                  <div className="rounded-[20px] bg-fit-surface p-3.5 text-xs font-semibold text-fit-mutedText dark:bg-fit-darkElevated dark:text-white/75">
                    {currentExercise.breathingTips?.length ? <p><strong className="text-fit-text dark:text-white">Breathing:</strong> {currentExercise.breathingTips[0]}</p> : null}
                    {currentExercise.regression && <p className="mt-1.5"><strong className="text-fit-text dark:text-white">Easier option:</strong> {currentExercise.regression}</p>}
                    {currentExercise.progression && <p className="mt-1.5"><strong className="text-fit-text dark:text-white">Harder option:</strong> {currentExercise.progression}</p>}
                    {currentExercise.safetyNotes?.length ? (
                      <p className="mt-2 flex items-center gap-1.5 font-bold text-fit-text dark:text-fit-warning">
                        <ShieldAlert size={14} className="shrink-0" /> {currentExercise.safetyNotes[0]}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <article className="rounded-[26px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-sm dark:border-white/10 dark:bg-fit-darkElevated">
          <p className="flex items-center gap-2 text-sm font-black text-fit-primary"><Target size={17} /> Why this workout</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-fit-mutedText">
            {workout.whyThisWorkout ?? "This workout supports your goal with balanced exercise selection and beginner-friendly pacing."}
          </p>
          {workout.cardioAdvice && (
            <p className="mt-3 rounded-[18px] bg-fit-secondary/12 p-3 text-sm font-semibold leading-6 text-fit-text dark:text-white">
              {workout.cardioAdvice}
            </p>
          )}
        </article>

        <div>
          <h2 className="mb-3 text-lg font-black text-fit-text dark:text-white">All exercises in this session</h2>
          <div className="grid items-start gap-3 lg:grid-cols-2">
            {workout.exercises.map((exercise, index) => {
              const done = Math.min(exercise.sets, completedSets[exercise.name] ?? 0);
              const isComplete = done >= exercise.sets;
              const isFocused = index === safeIndex;
              const notesOpen = openQueueNotes === exercise.name;

              return (
                <article
                  key={exercise.name}
                  className={`rounded-[26px] border p-4 shadow-sm transition-colors ${
                    isFocused
                      ? "border-fit-primary bg-fit-primary/5 dark:border-fit-accent/60 dark:bg-fit-primary/15"
                      : isComplete
                        ? "border-fit-success/45 bg-fit-success/10"
                        : "border-fit-border bg-fit-surfaceElevated dark:border-white/10 dark:bg-fit-darkElevated"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] text-sm font-black ${
                      isComplete
                        ? "bg-fit-success text-fit-ink"
                        : isFocused
                          ? "bg-fit-primary text-white"
                          : "bg-fit-muted text-fit-text dark:bg-white/10 dark:text-white"
                    }`}>
                      {isComplete ? <Check size={17} /> : index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-black text-fit-text dark:text-white">{exercise.name}</h3>
                        <span className="rounded-full bg-fit-muted px-2.5 py-0.5 text-[11px] font-black text-fit-mutedText dark:bg-white/10 dark:text-white/75">
                          {exerciseCalories(exercise, state.profile.weightKg)} cal/set
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-fit-mutedText">
                        {exercise.sets} sets · {exercise.reps} · {exercise.restSeconds}s rest
                      </p>
                      <p className="mt-2 text-xs font-semibold leading-5 text-fit-mutedText">
                        {exercise.goodFor ?? exercise.coachingTip ?? "Controlled reps with steady breathing."}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => focusExercise(index)}
                          className={`h-9 rounded-[14px] px-3.5 text-xs font-black transition-transform active:scale-95 ${
                            isFocused
                              ? "bg-fit-primary text-white"
                              : "bg-fit-text text-white dark:bg-white dark:text-fit-bg"
                          }`}
                        >
                          {isFocused ? "In studio" : "Train this"}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSets(exercise.name, done + 1, exercise.sets, exercise.restSeconds, true)}
                          disabled={isComplete}
                          className="inline-flex h-9 items-center gap-1 rounded-[14px] bg-fit-success px-3 text-xs font-black text-fit-ink transition-transform active:scale-95 disabled:opacity-75"
                        >
                          <Check size={14} /> {isComplete ? "Done" : `Set ${done}/${exercise.sets}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenQueueNotes(notesOpen ? null : exercise.name)}
                          className="ml-auto inline-flex h-9 items-center gap-1 rounded-[14px] bg-fit-muted px-3 text-xs font-black text-fit-text dark:bg-white/10 dark:text-white"
                        >
                          <span>Cues</span>
                          {notesOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>

                      {notesOpen && (
                        <div className="mt-3 space-y-2 rounded-[18px] bg-fit-muted p-3 text-xs font-semibold text-fit-mutedText dark:bg-white/5 dark:text-white/75">
                          {exercise.formCues && (
                            <div className="flex flex-wrap gap-1.5">
                              {exercise.formCues.map((cue) => (
                                <span key={cue} className="rounded-full bg-fit-surface px-2.5 py-0.5 text-[11px] font-black text-fit-text dark:bg-white/10 dark:text-white">
                                  {cue}
                                </span>
                              ))}
                            </div>
                          )}
                          {exercise.instructions?.slice(0, 3).map((step) => (
                            <p key={step}>• {step}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      {toast && <ToastNotification message={toast} />}
    </AppShell>
  );
}

function exerciseCalories(exercise: Workout["exercises"][number], weightKg: number) {
  return calculateCaloriesBurned({
    userWeightKg: weightKg,
    metValue: exercise.metValue ?? 3.5,
    durationMinutes: exercise.durationMinutesPerSet ?? 0.75
  });
}
