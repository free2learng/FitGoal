"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { NumberStepper } from "@/components/NumberStepper";
import { activityLevelLabels } from "@/lib/calories";
import { createState, loadState, updateProfile } from "@/lib/storage";
import { ActivityLevel, DietPreference, Equipment, FitGoalState, FitnessLevel, Goal, Sex } from "@/lib/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [existing, setExisting] = useState<FitGoalState | null>(null);
  const [goal, setGoal] = useState<Goal>("fat-loss");
  const [sex, setSex] = useState<Sex | null>(null);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | null>(null);
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>("beginner");
  const [equipment, setEquipment] = useState<Equipment>("none");
  const [dietPreference, setDietPreference] = useState<DietPreference>("balanced");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      setExisting(saved);
      setGoal(saved.profile.goal);
      setSex(saved.profile.sex ?? null);
      setActivityLevel(saved.profile.activityLevel ?? null);
      setFitnessLevel(saved.profile.fitnessLevel);
      setEquipment(saved.profile.equipment);
      setDietPreference(saved.profile.dietPreference);
    }
    setReady(true);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sex || !activityLevel) {
      setError("Please choose the calorie formula and your daily activity so your numbers are accurate.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const profile = {
      goal,
      age: Number(form.get("age")),
      heightCm: Number(form.get("heightCm")),
      weightKg: Number(form.get("weightKg")),
      fitnessLevel,
      equipment,
      dietPreference,
      sex,
      activityLevel
    };
    if (existing) updateProfile(existing, profile);
    else createState(profile);
    router.push("/dashboard");
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-fit-bg px-3 py-3 text-fit-text sm:px-5 sm:py-6">
        <div className="mx-auto min-h-[calc(100vh-1.5rem)] w-full max-w-3xl animate-pulse rounded-[34px] border border-fit-border bg-fit-surfaceElevated p-6 dark:border-white/10 dark:bg-fit-darkElevated" />
      </main>
    );
  }

  const profile = existing?.profile;

  return (
    <main className="min-h-screen bg-fit-bg px-3 py-3 text-fit-text sm:px-5 sm:py-6">
      <form onSubmit={submit} className="mx-auto min-h-[calc(100vh-1.5rem)] w-full max-w-3xl space-y-6 rounded-[34px] border border-fit-border bg-fit-surfaceElevated px-4 py-6 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-fit-darkElevated sm:px-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-normal text-fit-primary">{existing ? "Your details" : "FitGoal quiz"}</p>
          <h1 className="mt-2 text-[clamp(2rem,9vw,3.6rem)] font-black leading-[0.95] text-fit-text dark:text-white">{existing ? "Update your details." : "Tell us where you are starting."}</h1>
          {existing && <p className="mt-2 text-sm font-bold text-fit-mutedText">Your food logs, workouts and progress are kept.</p>}
        </div>
        <Field label="Goal">
          <Segment value={goal} onChange={setGoal} options={[["fat-loss", "Fat loss"], ["belly-fat-reduction", "Belly fat"], ["muscle-gain", "Muscle gain"], ["maintenance", "Maintain"]]} />
        </Field>
        <Field label="Calculate my calories as">
          <Segment value={sex} onChange={setSex} options={[["female", "Female"], ["male", "Male"]]} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberStepper name="age" label="Age" defaultValue={profile?.age ?? 30} min={13} max={100} step={1} presets={[18, 25, 35, 50]} />
          <NumberStepper name="heightCm" label="Height" defaultValue={profile?.heightCm ?? 175} min={100} max={230} step={1} unit="cm" presets={[160, 170, 180]} />
          <NumberStepper name="weightKg" label="Weight" defaultValue={profile?.weightKg ?? 78} min={30} max={250} step={0.5} unit="kg" presets={[60, 75, 90]} />
        </div>
        <Field label="Daily activity, not counting workouts">
          <Segment value={activityLevel} onChange={setActivityLevel} options={(Object.keys(activityLevelLabels) as ActivityLevel[]).map((level) => [level, activityLevelLabels[level]])} />
        </Field>
        <Field label="Fitness level">
          <Segment value={fitnessLevel} onChange={setFitnessLevel} options={[["beginner", "Beginner"], ["intermediate", "Regular"], ["athletic", "Athletic"]]} />
        </Field>
        <Field label="Equipment">
          <Segment value={equipment} onChange={setEquipment} options={[["none", "None"], ["dumbbells", "Dumbbells"], ["gym", "Gym"]]} />
        </Field>
        <Field label="Diet preference">
          <Segment value={dietPreference} onChange={setDietPreference} options={[["balanced", "Balanced"], ["high-protein", "High protein"], ["vegetarian", "Vegetarian"]]} />
        </Field>
        {error && <p role="alert" className="rounded-[20px] bg-fit-danger/10 p-3 text-sm font-bold text-fit-danger">{error}</p>}
        <button className="flex h-14 w-full items-center justify-center gap-2 rounded-[24px] bg-fit-text text-base font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg">
          {existing ? "Save my details" : "Build my plan"} <ArrowRight size={20} />
        </button>
      </form>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="block">
      <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">{label}</span>
      {children}
    </div>
  );
}

function Segment<T extends string>({ value, onChange, options }: { value: T | null; onChange: (value: T) => void; options: [T, string][] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map(([option, label]) => (
        <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={`min-h-12 rounded-[20px] border px-3 py-3 text-left text-sm font-black transition-transform active:scale-95 ${value === option ? "border-fit-text bg-fit-text text-white dark:border-white dark:bg-white dark:text-fit-bg" : "border-fit-border bg-fit-surfaceElevated text-fit-text dark:border-white/10 dark:bg-white/5 dark:text-white"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
