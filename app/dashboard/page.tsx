"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Flame, Footprints, RefreshCcw, Sparkles, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AchievementBadge, CalorieBalanceCard, HeroCard, HydrationTracker, MissionCard, ProteinProgressCard } from "@/components/PremiumUI";
import { addHydrationLog, completeToday, linkSignedInUser, loadState, skipToday, toggleHydrationAdjustment } from "@/lib/storage";
import { activityTotals, formatDistance, logsOn, logsThisWeek } from "@/lib/activity";
import { dailyCalorieBudget, profileNeedsCalorieDetails } from "@/lib/calories";
import { calorieTarget, estimateWorkoutCalories, macroTargets, planLabel, proteinTarget, todayKey, todaysWorkout, waterTargetMl } from "@/lib/generators";
import { calculateProteinPerMeal, foodLogTotals, suggestNextMeal } from "@/lib/nutrition";
import { FitGoalState, HydrationAdjustment } from "@/lib/types";

const waterOptions: { id: HydrationAdjustment; label: string }[] = [
  { id: "workout-day", label: "Workout day +500 ml" },
  { id: "hot-weather", label: "Hot day +500 ml" },
  { id: "high-sweat", label: "Heavy sweat +750 ml" }
];

export default function DashboardPage() {
  const [state, setState] = useState<FitGoalState | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      setState(saved);
      return;
    }
    // New device or cleared browser: if signed in, bring the account's saved data back first.
    void linkSignedInUser().then((linked) => {
      if (linked?.state) setState(linked.state);
      else window.location.href = "/onboarding";
    }).catch(() => {
      window.location.href = "/onboarding";
    });
  }, []);

  if (!state) return null;

  const today = todayKey();
  const workout = todaysWorkout(state);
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

  function logWater(amountMl: number) {
    if (!state) return;
    setState(addHydrationLog(state, { date: today, amountMl, drinkType: "water" }));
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
            <div className="flex flex-wrap gap-2">
              <AchievementBadge label={`${streak}-day streak`} detail="keep the glow" icon={<Sparkles size={16} />} />
              <AchievementBadge label="Energy check" detail="quick mood soon" icon={<Flame size={16} />} />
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
          <button onClick={() => setState(completeToday(state))} className="flex h-14 items-center justify-center gap-2 rounded-[24px] bg-fit-success text-sm font-black text-fit-ink shadow-premium transition-transform active:scale-95">
            <Check size={18} /> Mission done
          </button>
          <button onClick={() => setState(skipToday(state))} className="flex h-14 items-center justify-center gap-2 rounded-[24px] border border-fit-border bg-fit-surfaceElevated text-sm font-black text-fit-text shadow-sm transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white">
            <RefreshCcw size={18} /> Shift plan
          </button>
        </div>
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

      </section>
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
