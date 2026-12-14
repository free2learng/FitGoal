"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NumberStepper } from "@/components/NumberStepper";
import { PageSkeleton, ToastNotification } from "@/components/PremiumUI";
import { calorieTarget, todayKey } from "@/lib/generators";
import { addProgress, deleteProgressEntry, loadState } from "@/lib/storage";
import { FitGoalState } from "@/lib/types";

export default function ProgressPage() {
  const router = useRouter();
  const [state, setState] = useState<FitGoalState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (!saved) {
      router.replace("/onboarding");
      return;
    }
    setState(saved);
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

  const chronological = [...state.progress].sort((a, b) => a.date.localeCompare(b.date));
  const latest = state.progress[0];
  const oldest = chronological[0];
  const weightDelta = latest && oldest ? Number((latest.weightKg - oldest.weightKg).toFixed(1)) : 0;
  const waistDelta = latest && oldest ? Number((latest.waistCm - oldest.waistCm).toFixed(1)) : 0;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state) return;
    const form = new FormData(event.currentTarget);
    setState(addProgress(state, {
      date: String(form.get("date")),
      weightKg: Number(form.get("weightKg")),
      waistCm: Number(form.get("waistCm")),
      calories: Number(form.get("calories")),
      workoutsCompleted: Number(form.get("workoutsCompleted"))
    }));
    setToast("Check-in saved!");
  }

  function removeEntry(id: string) {
    if (!state) return;
    if (!window.confirm("Delete this check-in? This can't be undone.")) return;
    setState(deleteProgressEntry(state, id));
    setToast("Check-in removed");
  }

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-normal text-fit-primary">Progress tracker</p>
          <h1 className="mt-2 text-[clamp(2rem,9vw,3.5rem)] font-black leading-[0.95] text-fit-text dark:text-white">Small updates, clear momentum.</h1>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryTile label="Current weight" value={`${latest?.weightKg ?? state.profile.weightKg} kg`} />
          <SummaryTile label="Weight change" value={`${weightDelta > 0 ? "+" : ""}${weightDelta} kg`} />
          <SummaryTile label="Latest waist" value={`${latest?.waistCm ?? Math.round(state.profile.heightCm * 0.48)} cm`} />
          <SummaryTile label="Workouts done" value={`${state.completedWorkoutDates.length}`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title="Weight trend"
            unit="kg"
            delta={weightDelta}
            points={chronological.map((entry) => ({ label: entry.date, value: entry.weightKg }))}
            strokeColor="#7c5cff"
          />
          <TrendChart
            title="Waist trend"
            unit="cm"
            delta={waistDelta}
            points={chronological.map((entry) => ({ label: entry.date, value: entry.waistCm }))}
            strokeColor="#00c2ff"
          />
        </div>

        <form onSubmit={submit} className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input name="date" label="Date" type="date" defaultValue={todayKey()} />
            <NumberStepper name="weightKg" label="Weight" defaultValue={latest?.weightKg ?? state.profile.weightKg} min={30} max={250} step={0.5} unit="kg" />
            <NumberStepper name="waistCm" label="Waist" defaultValue={latest?.waistCm ?? 80} min={40} max={200} step={0.5} unit="cm" />
            <Input name="calories" label="Calories" type="number" defaultValue={calorieTarget(state.profile)} />
            <Input name="workoutsCompleted" label="Workouts" type="number" defaultValue={state.completedWorkoutDates.length} />
          </div>
          <button className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[22px] bg-fit-text text-sm font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg">
            <Plus size={18} /> Add check-in
          </button>
        </form>

        <div className="grid gap-3 lg:grid-cols-2">
          {state.progress.map((entry) => (
            <article key={entry.id} className="rounded-[26px] bg-fit-muted p-4 dark:bg-white/5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-black text-fit-text dark:text-white">{entry.date}</p>
                  <p className="mt-1 text-sm font-semibold text-fit-mutedText">Weight {entry.weightKg}kg · Waist {entry.waistCm}cm</p>
                  <p className="mt-1 text-xs font-bold text-fit-mutedText">{entry.calories} cal · {entry.workoutsCompleted} workouts</p>
                </div>
                {state.progress.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEntry(entry.id)}
                    aria-label={`Delete check-in on ${entry.date}`}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] text-fit-mutedText transition-colors hover:bg-white/70 dark:hover:bg-white/10"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      {toast && <ToastNotification message={toast} />}
    </AppShell>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-sm dark:border-white/10 dark:bg-fit-darkElevated">
      <p className="text-[11px] font-black uppercase tracking-normal text-fit-mutedText">{label}</p>
      <p className="mt-1 text-2xl font-black text-fit-text dark:text-white">{value}</p>
    </div>
  );
}

function TrendChart({
  title,
  unit,
  delta,
  points,
  strokeColor
}: {
  title: string;
  unit: string;
  delta: number;
  points: { label: string; value: number }[];
  strokeColor: string;
}) {
  const width = 320;
  const height = 110;
  const padX = 14;
  const padY = 16;

  const values = points.map((p) => p.value);
  const minVal = values.length ? Math.min(...values) : 0;
  const maxVal = values.length ? Math.max(...values) : 1;
  const range = Math.max(0.5, maxVal - minVal);

  const coords = points.map((point, index) => {
    const x = points.length <= 1 ? width / 2 : padX + (index / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (point.value - minVal) / range) * (height - padY * 2);
    return { x, y, ...point };
  });

  const pathD = coords.map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");

  return (
    <article className="rounded-[28px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black text-fit-text dark:text-white">{title}</h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-fit-muted px-2.5 py-1 text-xs font-black text-fit-text dark:bg-white/10 dark:text-white">
          {delta <= 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
          {delta > 0 ? "+" : ""}{delta} {unit}
        </span>
      </div>

      {points.length <= 1 ? (
        <p className="mt-4 rounded-[18px] bg-fit-muted p-4 text-xs font-bold text-fit-mutedText dark:bg-white/5">
          Add one more check-in to plot your {title.toLowerCase()} line over time.
        </p>
      ) : (
        <div className="mt-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-28 w-full overflow-visible" role="img" aria-label={`${title} chart`}>
            <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            {coords.map((c) => (
              <circle key={`${c.label}-${c.x}`} cx={c.x} cy={c.y} r="4.5" fill={strokeColor} stroke="#ffffff" strokeWidth="2" />
            ))}
          </svg>
          <div className="mt-1 flex justify-between text-[11px] font-bold text-fit-mutedText">
            <span>{points[0].label}: {points[0].value} {unit}</span>
            <span>{points[points.length - 1].label}: {points[points.length - 1].value} {unit}</span>
          </div>
        </div>
      )}
    </article>
  );
}

function Input({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">{label}</span>
      <input required className="h-14 w-full rounded-[24px] border border-fit-border bg-fit-surfaceElevated px-3 text-sm font-bold text-fit-text outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5 dark:text-white" {...props} />
    </label>
  );
}
