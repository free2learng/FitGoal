"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Flame, RefreshCcw, Sparkles, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AchievementBadge, CalorieBalanceCard, HeroCard, HydrationTracker, MissionCard, ProteinProgressCard } from "@/components/PremiumUI";
import { addHydrationLog, completeToday, loadState, skipToday } from "@/lib/storage";
import { dailyCalorieBudget, profileNeedsCalorieDetails } from "@/lib/calories";
import { calorieTarget, estimateWorkoutCalories, macroTargets, planLabel, proteinTarget, todayKey, todaysWorkout } from "@/lib/generators";
import { calculateProteinPerMeal, foodLogTotals } from "@/lib/nutrition";
import { FitGoalState } from "@/lib/types";

export default function DashboardPage() {
  const [state, setState] = useState<FitGoalState | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (!saved) window.location.href = "/onboarding";
    setState(saved);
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
  const { budget, left } = dailyCalorieBudget({ target: calories, exerciseBurned: completedWorkoutCalories, eaten: eatenTotals.calories, planned: plannedTotals.calories });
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
  const waterGoal = Math.round(state.profile.weightKg * 35);
  const waterLogged = todaysHydrationLogs.reduce((sum, entry) => sum + entry.amountMl, 0);
  const streak = Math.max(1, state.completedWorkoutDates.length + Math.min(2, todaysFoodLogs.length));

  function logWater(amountMl: number) {
    if (!state) return;
    setState(addHydrationLog(state, { date: today, amountMl, drinkType: "water" }));
  }

  return (
    <AppShell>
      <section className="mx-auto grid w-full max-w-5xl gap-5 px-4 pb-8 pt-5 sm:px-5 lg:grid-cols-2">
        <div className="space-y-5 lg:col-span-2">
        <HeroCard
          eyebrow={planLabel(state.profile.goal)}
          title="Today, we move."
          body={`Mission: ${workout.dayTheme ?? workout.focus}. ${todaysFoodLogs.length ? "Your food log is live." : "Log your first meal to tune the plan."}`}
          icon={<Zap size={24} />}
          action={
            <div className="flex gap-2 overflow-x-auto pb-1">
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
          <button onClick={() => setState(completeToday(state))} className="flex h-14 items-center justify-center gap-2 rounded-[24px] bg-fit-success text-sm font-black text-fit-bg shadow-premium transition-transform active:scale-95">
            <Check size={18} /> Mission done
          </button>
          <button onClick={() => setState(skipToday(state))} className="flex h-14 items-center justify-center gap-2 rounded-[24px] border border-fit-border bg-fit-surfaceElevated text-sm font-black text-fit-text shadow-sm transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white">
            <RefreshCcw size={18} /> Shift plan
          </button>
        </div>
        </div>

        <div className="space-y-5">
        <CalorieBalanceCard eaten={eatenTotals.calories} burned={completedWorkoutCalories} remaining={remainingCalories} status={calorieStatus} percent={caloriePercent} />

        <ProteinProgressCard eaten={eatenTotals.protein + plannedTotals.protein} target={macros.protein} perMeal={proteinPerMeal} />
        </div>

        <div className="lg:col-span-2">
        <HydrationTracker logged={waterLogged} target={waterGoal} onAdd={logWater} />
        </div>

      </section>
    </AppShell>
  );
}
