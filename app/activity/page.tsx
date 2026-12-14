"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, Footprints, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton, ToastNotification } from "@/components/PremiumUI";
import { activityTotals, activityTypeOrder, activityTypes, formatDistance, logsOn, logsThisWeek, resolveActivity, toKm } from "@/lib/activity";
import { todayKey } from "@/lib/generators";
import { addActivityLog, deleteActivityLog, loadState, setDistanceUnit } from "@/lib/storage";
import { ActivityType, FitGoalState } from "@/lib/types";

export default function ActivityPage() {
  const router = useRouter();
  const [state, setState] = useState<FitGoalState | null>(null);
  const [type, setType] = useState<ActivityType>("walk");
  const [minutes, setMinutes] = useState("");
  const [distance, setDistance] = useState("");
  const [steps, setSteps] = useState("");
  const [date, setDate] = useState(todayKey());
  const [toast, setToast] = useState("");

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
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!state) {
    return (
      <AppShell>
        <PageSkeleton />
      </AppShell>
    );
  }

  const unit = state.distanceUnit ?? "km";
  const info = activityTypes[type];
  const today = todayKey();
  const preview = resolveActivity({
    type,
    minutes: parseNumber(minutes),
    // Hidden boxes (for example distance on Yoga) are ignored even if they still hold a number.
    distanceKm: info.kmPerHour !== null && distance ? toKm(parseNumber(distance) ?? 0, unit) : undefined,
    steps: parseNumber(steps)
  }, state.profile);
  const todayTotals = activityTotals(logsOn(state.activityLogs, today));
  const weekTotals = activityTotals(logsThisWeek(state.activityLogs, today));
  const history = [...(state.activityLogs ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.loggedAt.localeCompare(a.loggedAt)).slice(0, 30);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state || !preview) return;
    setState(addActivityLog(state, { date, type, ...preview }));
    setMinutes("");
    setDistance("");
    setSteps("");
    setToast(`${info.label} saved: ${preview.calories} kcal burned`);
  }

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-black text-fit-mutedText">
          <ArrowLeft size={18} /> Home
        </Link>
        <div>
          <p className="text-sm font-bold uppercase tracking-normal text-fit-primary">Activity log</p>
          <h1 className="mt-2 text-[clamp(2rem,9vw,3.5rem)] font-black leading-[0.95] text-fit-text dark:text-white">Log a walk, run or ride.</h1>
          <p className="mt-3 text-sm font-bold leading-6 text-fit-mutedText">
            Enter the time, the distance or your steps. Whatever you fill in, FitGoal works out the rest and adds the calories to today&apos;s &quot;Calories left&quot; on Home.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">
          <form onSubmit={submit} className="space-y-4 rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
            <div role="group" aria-label="Activity type" className="flex flex-wrap gap-2">
              {activityTypeOrder.map((option) => (
                <button key={option} type="button" aria-pressed={type === option} onClick={() => setType(option)} className={`rounded-full px-4 py-2 text-xs font-black transition-transform active:scale-95 ${type === option ? "bg-fit-text text-white dark:bg-white dark:text-fit-ink" : "bg-fit-muted text-fit-mutedText dark:bg-white/5 dark:text-white/60"}`}>
                  {activityTypes[option].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
              <NumberField label="Time" suffix="min" value={minutes} onChange={setMinutes} />
              {info.kmPerHour !== null && (
                <div className="min-w-0">
                  <NumberField label="Distance" suffix={unit} value={distance} onChange={setDistance} decimal />
                  <div role="group" aria-label="Distance unit" className="mt-2 flex gap-2">
                    {(["km", "mi"] as const).map((option) => (
                      <button key={option} type="button" aria-pressed={unit === option} onClick={() => setState(setDistanceUnit(state, option))} className={`rounded-full px-3 py-1 text-xs font-black ${unit === option ? "bg-fit-primary text-white" : "bg-fit-muted text-fit-mutedText dark:bg-white/5"}`}>
                        {option === "km" ? "Kilometres" : "Miles"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {info.stepsPerMinute !== null && <NumberField label="Steps" suffix="steps" value={steps} onChange={setSteps} />}
              <label className="block min-w-0">
                <span className="text-sm font-black text-fit-text dark:text-white">Date</span>
                <input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value || today)} className="mt-1 h-12 w-full min-w-0 rounded-[18px] border border-fit-border bg-fit-muted px-3 text-base font-bold text-fit-text outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5 dark:text-white" />
              </label>
            </div>

            <p className="rounded-[20px] bg-fit-muted p-3 text-sm font-bold text-fit-text dark:bg-white/5 dark:text-white" aria-live="polite">
              {preview
                ? `About ${preview.calories} kcal over ${preview.minutes} min${preview.distanceKm ? `, ${formatDistance(preview.distanceKm, unit)}` : ""}.`
                : "Fill in at least one box to see the calories."}
            </p>
            <button type="submit" disabled={!preview} className="h-12 w-full rounded-[20px] bg-fit-success text-sm font-black text-fit-ink transition-transform active:scale-95 disabled:opacity-50">
              Save activity
            </button>
            <p className="text-xs font-bold leading-5 text-fit-mutedText">
              Log walks and workouts you set out to do. Everyday steps around the house are already counted in your daily activity setting, so logging them here would count them twice.
            </p>
          </form>

          <div className="space-y-5">
            <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
              <p className="flex items-center gap-2 text-sm font-black text-fit-primary"><Footprints size={17} /> Totals</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Total label="Today" calories={todayTotals.calories} minutes={todayTotals.minutes} distance={formatDistance(todayTotals.distanceKm, unit)} />
                <Total label="Last 7 days" calories={weekTotals.calories} minutes={weekTotals.minutes} distance={formatDistance(weekTotals.distanceKm, unit)} />
              </div>
            </article>

            <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated sm:p-5">
              <h2 className="text-lg font-black text-fit-text dark:text-white">Recent activity</h2>
              {history.length === 0 && <p className="mt-2 text-sm font-bold text-fit-mutedText">Nothing logged yet.</p>}
              <ul className="mt-3 space-y-2">
                {history.map((log) => (
                  <li key={log.id} className="flex items-center justify-between gap-3 rounded-[18px] bg-fit-muted p-3 text-sm dark:bg-white/5">
                    <span className="min-w-0">
                      <span className="block font-black text-fit-text dark:text-white">{activityTypes[log.type].label} · {log.calories} kcal</span>
                      <span className="block text-xs font-bold text-fit-mutedText">
                        {log.date === today ? "Today" : log.date} · {log.minutes} min{log.distanceKm ? ` · ${formatDistance(log.distanceKm, unit)}` : ""}{log.steps ? ` · ${log.steps.toLocaleString()} steps` : ""}
                      </span>
                    </span>
                    <button type="button" onClick={() => setState(deleteActivityLog(state, log.id))} aria-label={`Delete ${activityTypes[log.type].label} on ${log.date}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] text-fit-mutedText hover:bg-white/70 dark:hover:bg-white/10">
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>
      {toast && <ToastNotification message={toast} />}
    </AppShell>
  );
}

function NumberField({ label, suffix, value, onChange, decimal }: { label: string; suffix: string; value: string; onChange: (value: string) => void; decimal?: boolean }) {
  return (
    <label className="block min-w-0">
      <span className="text-sm font-black text-fit-text dark:text-white">{label}</span>
      <span className="mt-1 flex h-12 items-center rounded-[18px] border border-fit-border bg-fit-muted px-3 focus-within:border-fit-primary dark:border-white/10 dark:bg-white/5">
        <input type="number" inputMode={decimal ? "decimal" : "numeric"} min="0" step={decimal ? "0.01" : "1"} value={value} onChange={(event) => onChange(event.target.value)} className="w-full min-w-0 bg-transparent text-base font-bold text-fit-text outline-none dark:text-white" />
        <span className="shrink-0 pl-2 text-xs font-black text-fit-mutedText">{suffix}</span>
      </span>
    </label>
  );
}

function Total({ label, calories, minutes, distance }: { label: string; calories: number; minutes: number; distance: string }) {
  return (
    <div className="rounded-[20px] bg-fit-muted p-3 dark:bg-white/5">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-fit-mutedText">{label}</p>
      <p className="mt-1 text-lg font-black leading-tight text-fit-text dark:text-white">{calories} kcal</p>
      <p className="text-xs font-bold text-fit-mutedText">{minutes} min · {distance}</p>
    </div>
  );
}

function parseNumber(value: string) {
  const number = Number(value);
  return value.trim() && Number.isFinite(number) && number > 0 ? number : undefined;
}
