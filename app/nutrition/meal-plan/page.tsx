"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Utensils } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PremiumUI";
import { calorieTarget, dietPlan, planLabel, proteinTarget } from "@/lib/generators";
import { loadState } from "@/lib/storage";
import { FitGoalState } from "@/lib/types";

export default function MealPlanPage() {
  const router = useRouter();
  const [state, setState] = useState<FitGoalState | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (!saved) {
      router.replace("/onboarding");
      return;
    }
    setState(saved);
  }, [router]);

  if (!state) {
    return (
      <AppShell>
        <PageSkeleton />
      </AppShell>
    );
  }

  const plan = dietPlan(state.profile);
  const calories = calorieTarget(state.profile);
  const protein = proteinTarget(state.profile);

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <Link href="/nutrition/food-library" className="inline-flex items-center gap-2 text-sm font-black text-fit-mutedText">
          <ArrowLeft size={18} /> Food
        </Link>
        <div>
          <p className="text-sm font-bold uppercase tracking-normal text-fit-primary">{planLabel(state.profile.goal)} meal plan</p>
          <h1 className="mt-2 text-[clamp(2rem,9vw,3.5rem)] font-black leading-[0.95] text-fit-text dark:text-white">7 days of meal ideas.</h1>
          <p className="mt-3 text-sm font-bold leading-6 text-fit-mutedText">
            Portions are sized to your {calories} kcal daily target, aiming for about {protein} g protein. Use it as a guide and log what you actually eat in Food.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {plan.map((day) => (
            <article key={day.day} className="rounded-[28px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-sm dark:border-white/10 dark:bg-fit-darkElevated">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase text-fit-mutedText">Day {day.day}</p>
                  <h2 className="text-lg font-black text-fit-text dark:text-white">{day.title}</h2>
                </div>
                <p className="shrink-0 text-right text-sm font-black text-fit-text dark:text-white">
                  {day.calories} kcal<br /><span className="text-fit-primary">{day.protein} g protein</span>
                </p>
              </div>
              <ul className="mt-3 space-y-2">
                {day.meals.map((meal) => (
                  <li key={meal.name} className="flex items-center justify-between gap-3 rounded-[18px] bg-fit-muted p-3 text-sm dark:bg-white/5">
                    <span className="flex min-w-0 items-center gap-2 font-bold text-fit-text dark:text-white"><Utensils size={14} className="shrink-0" /> {meal.name}</span>
                    <span className="shrink-0 font-bold text-fit-mutedText">{meal.calories} kcal · {meal.protein} g</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
