"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Flame, Footprints, RefreshCcw, Sparkles, Undo2, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AchievementBadge, CalorieBalanceCard, HeroCard, HydrationTracker, MissionCard, PageSkeleton, ProteinProgressCard, ToastNotification } from "@/components/PremiumUI";
import { addHydrationLog, completeToday, linkSignedInUser, loadState, saveDailyCheckIn, skipToday, toggleHydrationAdjustment, uncompleteToday } from "@/lib/storage";
import { activityTotals, formatDistance, logsOn, logsThisWeek } from "@/lib/activity";
import { dailyCalorieBudget, profileNeedsCalorieDetails } from "@/lib/calories";
import { calorieTarget, estimateWorkoutCalories, macroTargets, planLabel, proteinTarget, todayKey, todaysWorkout, waterTargetMl, workoutPlan } from "@/lib/generators";
import { calculateProteinPerMeal, foodLogTotals, suggestNextMeal } from "@/lib/nutrition";
import { FitGoalState, HydrationAdjustment } from "@/lib/types";

const waterOptions: { id: HydrationAdjustment; label: string }[] = [
  { id: "workout-day", label: "Workout day +500 ml" },
  { id: "hot-weather", label: "Hot day +500 ml" },
  { id: "high-sweat", label: "Heavy sweat +750 ml" }
];

const energyLevels: { score: 1 | 2 | 3 | 4 | 5; label: string; tip: string }[] = [
  { score: 1, label: "Low", tip: "Keep it gentle today: shorter sets, longer rests, and a walk count as a win." },
  { score: 2, label: "Tired", tip: "Focus on clean, controlled reps and hydrate well." },
  { score: 3, label: "Steady", tip: "Stick to your planned sets and steady pace." },
  { score: 4, label: "Strong", tip: "Great energy—focus on smooth form and full range." },
  { score: 5, label: "Fired up", tip: "High readiness! Aim for crisp reps and strong posture." }
];

export default function DashboardPage() {
  const router = useRouter();
  const [state, setState] = useState<FitGoalState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      setState(saved);
      return;
    }
    // New device or cleared browser: if signed in, bring the account's saved data back first.
    void linkSignedInUser().then((linked) => {
      if (linked?.state) setState(linked.state);
      else router.replace("/onboarding");
    }).catch(() => {
      router.replace("/onboarding");
    });
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!state) {
    return (
      <AppShell>
        <PageSkeleton />
      </AppShell>
    );
  }

  const today = todayKey();
  const workout = todaysWorkout(state);
  const weekSchedule = workoutPlan(state);
  const macros = macroTargets(state.profile);
  const calories = calorieTarget(state.profile);
  const protein = proteinTarget(state.profile);
  const todaysFoodLogs = (state.foodLogs ?? []).filter((entry) => entry.date === today);
  const eatenTotals = foodLogTotals(todaysFoodLogs.filter((entry) => entry.status === "eaten"));
  const plannedTotals = foodLogTotals(todaysFoodLogs.filter((entry) => entry.status === "planned"));
  const todaysHydrationLogs = (state.hydrationLogs ?? []).filter((entry) => entry.date === today);
  const workoutBurn = estimateWorkoutCalories(workout, state.profile.weightKg);
  const workoutDone = state.completedWorkoutDates.includes(today);
  // Exercise only counts once it is done; the target itself excludes workouts, so nothing is counted twice.
  const completedWorkoutCalories = workoutDone ? workoutBurn : 0;
  // Walks, runs and rides logged on the Activity page also add to today's budget.
  const activityToday = activityTotals(logsOn(state.activityLogs, today));
  const activityWeek = activityTotals(logsThisWeek(state.activityLogs, today));
  const distanceUnit = state.distanceUnit ?? "km";
  const exerciseBurned = completedWorkoutCalories + activityToday.calories;
  const { budget, left } = dailyCalorieBudget({ target: calories, exerciseBurned, eaten: eatenTotals.calories, planned: plannedTotals.calories });
  const remainingCalories = Math.max(0, left);
  const calorieStatus = left < 0
    ? `${Math.abs(left)} kcal over today's budget.`
    : state.profile.goal === "muscle-gain"
      ? `${left} kcal left to fuel growth.`
      : todaysFoodLogs.length
        ? `${left} kcal left today.`
        : `Your budget today is ${budget} kcal.`;
  const caloriePercent = Math.min(100, Math.round(((eatenTotals.calories + plannedTotals.calories) / Math.max(1, budget)) * 100));
  const proteinPerMeal = calculateProteinPerMeal({ dailyProteinGoal: protein, mealsPerDay: 4 });
  const waterAdjustments = state.hydrationAdjustments?.[today] ?? [];
  // A finished workout counts as a workout day for water even if the toggle was not pressed.
  const effectiveWaterAdjustments: HydrationAdjustment[] = workoutDone && !waterAdjustments.includes("workout-day") ? [...waterAdjustments, "workout-day"] : waterAdjustments;
  const waterGoal = waterTargetMl(state.profile, effectiveWaterAdjustments);
  const proteinLeft = Math.max(0, macros.protein - eatenTotals.protein - plannedTotals.protein);
  const nextMeal = suggestNextMeal(left, proteinLeft, state.profile.dietPreference === "vegetarian");
  const waterLogged = todaysHydrationLogs.reduce((sum, entry) => sum + entry.amountMl, 0);
  const streak = Math.max(1, state.completedWorkoutDates.length + Math.min(2, todaysFoodLogs.length));
  const todaysCheckIn = state.dailyCheckIns?.[today];
  const selectedEnergy = energyLevels.find((item) => item.score === todaysCheckIn?.energy);

  function logWater(amountMl: number) {
    if (!state) return;
    setState(addHydrationLog(state, { date: today, amountMl, drinkType: "water" }));
    setToast(`Added ${amountMl} ml water`);
  }

  function handleEnergySelect(score: 1 | 2 | 3 | 4 | 5) {
    if (!state) return;
    setState(saveDailyCheckIn(state, today, { energy: score }));
    setToast(`Energy logged: ${score}/5`);
  }

  return (
    <AppShell>
      <section className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-4 pb-8 pt-5 sm:px-5 lg:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-5 lg:col-span-2">
        <HeroCard
          eyebrow={planLabel(state.profile.goal)}
          title="Today, we move."
          body={`Mission: ${workout.dayTheme ?? workout.focus}. ${todaysFoodLogs.length ? "Your food log is live." : "Log your first meal to tune the plan."}`}
          icon={<Zap size={24} />}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/workouts/today"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-black text-fit-ink shadow-sm transition-transform active:scale-95"
              >
                Open guided workout
              </Link>
              <AchievementBadge label={`${streak}-day streak`} detail="keep the glow" icon={<Sparkles size={16} />} />
              <AchievementBadge
                label={selectedEnergy ? `Energy ${selectedEnergy.score}/5` : "Energy check"}
                detail={selectedEnergy ? selectedEnergy.label : "Rate below"}
                icon={<Flame size={16} />}
              />
            </div>
          }
        />
        </div>

        {profileNeedsCalorieDetails(state.profile) && (
          <Link href="/onboarding" className="block rounded-[24px] border border-fit-warning/40 bg-fit-warning/15 p-4 text-sm font-bold text-fit-text dark:text-white lg:col-span-2">
            Make your calorie numbers accurate: add your sex and daily activity. Tap to update your details.
          </Link>
        )}

        <div className="space-y-5">
        <MissionCard title={workout.title} focus={workout.focus} burn={workoutBurn} completed={workoutDone} />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (workoutDone) {
                setState(uncompleteToday(state));
                setToast("Workout marked incomplete");
              } else {
                setState(completeToday(state));
                setToast("Today's mission complete!");
              }
            }}
            className={`flex h-14 items-center justify-center gap-2 rounded-[24px] text-sm font-black shadow-premium transition-transform active:scale-95 ${
              workoutDone
                ? "border border-fit-success/40 bg-fit-success/20 text-fit-text dark:text-white"
                : "bg-fit-success text-fit-ink"
            }`}
          >
            {workoutDone ? <><Undo2 size={17} /> Done · Undo</> : <><Check size={18} /> Mission done</>}
          </button>
          <button
            type="button"
            onClick={() => {
              setState(skipToday(state));
              setToast("Plan shifted to your next workout");
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-[24px] border border-fit-border bg-fit-surfaceElevated text-sm font-black text-fit-text shadow-sm transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white"
          >
            <RefreshCcw size={18} /> Shift plan
          </button>
        </div>

        <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
          <p className="text-sm font-black text-fit-primary">Daily energy check-in</p>
          <p className="mt-1 text-xs font-bold text-fit-mutedText">How is your energy today?</p>
          <div className="mt-3 grid grid-cols-5 gap-1.5" role="group" aria-label="Daily energy rating">
            {energyLevels.map((item) => {
              const active = todaysCheckIn?.energy === item.score;
              return (
                <button
                  key={item.score}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleEnergySelect(item.score)}
                  className={`flex flex-col items-center rounded-[18px] px-1 py-2.5 text-center transition-transform active:scale-95 ${
                    active
                      ? "bg-fit-text text-white dark:bg-white dark:text-fit-bg"
                      : "bg-fit-muted text-fit-text dark:bg-white/5 dark:text-white"
                  }`}
                >
                  <span className="text-base font-black leading-none">{item.score}</span>
                  <span className="mt-1 text-[10px] font-bold opacity-80">{item.label}</span>
                </button>
              );
            })}
          </div>
          {selectedEnergy && (
            <p className="mt-3 rounded-[18px] bg-fit-muted p-3 text-xs font-bold leading-5 text-fit-text dark:bg-white/5 dark:text-white/90">
              {selectedEnergy.tip}
            </p>
          )}
        </article>

        <Link href="/activity" className="block rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium transition-transform active:scale-[0.98] dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
          <p className="flex items-center gap-2 text-sm font-black text-fit-primary"><Footprints size={17} /> Walks, runs and rides</p>
          <p className="mt-2 text-2xl font-black text-fit-text dark:text-white">
            {activityToday.count ? `${activityToday.calories} kcal burned today` : "Log a walk or run"}
          </p>
          <p className="mt-1 text-sm font-bold text-fit-mutedText">
            {activityToday.count
              ? `${activityToday.minutes} min · ${formatDistance(activityToday.distanceKm, distanceUnit)} today · ${formatDistance(activityWeek.distanceKm, distanceUnit)} in the last 7 days`
              : "Time, distance or steps. The calories are added to what you can eat today."}
          </p>
        </Link>
        </div>

        <div className="space-y-5">
        <CalorieBalanceCard eaten={eatenTotals.calories} burned={exerciseBurned} remaining={remainingCalories} status={calorieStatus} percent={caloriePercent} />

        <ProteinProgressCard eaten={eatenTotals.protein + plannedTotals.protein} target={macros.protein} perMeal={proteinPerMeal} />

        <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
          <p className="text-sm font-black text-fit-primary">Carbs and fats today</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <MacroBar label="Carbs" value={eatenTotals.carbs + plannedTotals.carbs} target={macros.carbs} />
            <MacroBar label="Fats" value={eatenTotals.fats + plannedTotals.fats} target={macros.fats} />
          </div>
          {nextMeal && (
            <p className="mt-4 rounded-[20px] bg-fit-muted p-3 text-sm font-bold text-fit-text dark:bg-white/5 dark:text-white">
              Next meal idea: <span className="font-black">{nextMeal.name}</span> ({nextMeal.calories} kcal, {nextMeal.protein} g protein).
            </p>
          )}
          <Link href="/nutrition/meal-plan" className="mt-3 inline-block text-sm font-black text-fit-primary underline-offset-4 hover:underline">See my 7-day meal plan</Link>
        </article>
        </div>

        <div className="lg:col-span-2">
        <HydrationTracker logged={waterLogged} target={waterGoal} onAdd={logWater} />
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Adjust today's water goal">
          {waterOptions.map((option) => {
            const active = effectiveWaterAdjustments.includes(option.id);
            return (
              <button key={option.id} type="button" aria-pressed={active} onClick={() => setState(toggleHydrationAdjustment(state, today, option.id))} className={`rounded-full px-4 py-2 text-xs font-black transition-transform active:scale-95 ${active ? "bg-fit-secondary text-fit-ink" : "bg-fit-muted text-fit-mutedText dark:bg-white/5 dark:text-white/60"}`}>
                {option.label}
              </button>
            );
          })}
        </div>
        </div>

        <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black text-fit-primary">Your 7-day workout split</p>
              <p className="text-xs font-bold text-fit-mutedText">Tap any day to preview exercises and coaching cues.</p>
            </div>
            <Link href="/workouts/today" className="text-xs font-black text-fit-primary underline-offset-4 hover:underline">
              Open today
            </Link>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {weekSchedule.map((dayPlan, idx) => (
              <Link
                key={dayPlan.id}
                href={`/workouts/${dayPlan.id}`}
                className={`rounded-[20px] border p-3.5 transition-transform active:scale-95 ${
                  idx === 0
                    ? "border-fit-primary/40 bg-fit-primary/10 dark:border-fit-accent/40 dark:bg-fit-primary/20"
                    : "border-fit-border bg-fit-muted dark:border-white/10 dark:bg-white/5"
                }`}
              >
                <p className="text-[10px] font-black uppercase tracking-[0.12em] text-fit-primary dark:text-fit-accent">
                  {idx === 0 ? "Today" : `Day ${dayPlan.day}`}
                </p>
                <p className="mt-1 line-clamp-1 text-sm font-black text-fit-text dark:text-white">{dayPlan.dayTheme ?? dayPlan.title}</p>
                <p className="mt-0.5 text-xs font-semibold text-fit-mutedText">{dayPlan.durationMinutes} min · {dayPlan.exercises.length} moves</p>
              </Link>
            ))}
          </div>
        </article>

      </section>
      {toast && <ToastNotification message={toast} />}
    </AppShell>
  );
}

function MacroBar({ label, value, target }: { label: string; value: number; target: number }) {
  const percent = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <div className="rounded-[20px] bg-fit-muted p-3 dark:bg-white/5">
      <p className="text-xs font-black uppercase text-fit-mutedText">{label}</p>
      <p className="mt-1 text-lg font-black text-fit-text dark:text-white">{value} / {target} g</p>
      <div className="mt-2 h-2 rounded-full bg-fit-border dark:bg-white/10">
        <div className="h-2 rounded-full bg-fit-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
