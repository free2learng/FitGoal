import { calculateCaloriesBurned } from "@/lib/calories";
import type { ActivityLogEntry, ActivityType, DistanceUnit, OnboardingProfile } from "@/lib/types";

export const KM_PER_MILE = 1.609344;

type ActivityInfo = {
  label: string;
  // Energy cost in METs, from the Adult Compendium of Physical Activities (pacompendium.com).
  met: number;
  // Typical pace, used only to work out the time when you give a distance but no time.
  kmPerHour: number | null;
  // Typical steps per minute and step length (as a share of height), used when you give steps.
  stepsPerMinute: number | null;
  strideShareOfHeight: number | null;
};

export const activityTypes: Record<ActivityType, ActivityInfo> = {
  walk: { label: "Walk", met: 3.5, kmPerHour: 4.8, stepsPerMinute: 100, strideShareOfHeight: 0.415 },
  "brisk-walk": { label: "Brisk walk", met: 4.3, kmPerHour: 5.6, stepsPerMinute: 115, strideShareOfHeight: 0.45 },
  hike: { label: "Hike", met: 6.0, kmPerHour: 4.0, stepsPerMinute: 100, strideShareOfHeight: 0.415 },
  jog: { label: "Jog", met: 7.0, kmPerHour: 8.0, stepsPerMinute: 150, strideShareOfHeight: 0.6 },
  run: { label: "Run", met: 9.8, kmPerHour: 9.7, stepsPerMinute: 160, strideShareOfHeight: 0.65 },
  cycle: { label: "Bike ride", met: 8.0, kmPerHour: 20, stepsPerMinute: null, strideShareOfHeight: null },
  swim: { label: "Swim", met: 6.0, kmPerHour: 2, stepsPerMinute: null, strideShareOfHeight: null },
  dance: { label: "Dance", met: 5.0, kmPerHour: null, stepsPerMinute: null, strideShareOfHeight: null },
  yoga: { label: "Yoga or stretching", met: 2.5, kmPerHour: null, stepsPerMinute: null, strideShareOfHeight: null },
  other: { label: "Other exercise", met: 4.0, kmPerHour: null, stepsPerMinute: null, strideShareOfHeight: null }
};

export const activityTypeOrder = Object.keys(activityTypes) as ActivityType[];

export type ActivityInput = {
  type: ActivityType;
  minutes?: number;
  distanceKm?: number;
  steps?: number;
};

export type ResolvedActivity = {
  minutes: number;
  distanceKm?: number;
  steps?: number;
  calories: number;
};

// Turn whatever the user typed (time, distance or steps) into minutes, distance and calories.
// Returns null when there is not enough to estimate anything.
export function resolveActivity(input: ActivityInput, profile: Pick<OnboardingProfile, "weightKg" | "heightCm">): ResolvedActivity | null {
  const info = activityTypes[input.type];
  const minutesGiven = positive(input.minutes);
  const distanceGiven = positive(input.distanceKm);
  const stepsGiven = info.stepsPerMinute ? positive(input.steps) : undefined;

  const distanceFromSteps = stepsGiven && info.strideShareOfHeight
    ? (stepsGiven * info.strideShareOfHeight * profile.heightCm) / 100_000
    : undefined;
  const distanceKm = distanceGiven ?? distanceFromSteps;

  // Time you typed wins; then time from steps (steps per minute); then time from distance (typical pace).
  const minutes = minutesGiven
    ?? (stepsGiven && info.stepsPerMinute ? stepsGiven / info.stepsPerMinute : undefined)
    ?? (distanceKm && info.kmPerHour ? (distanceKm / info.kmPerHour) * 60 : undefined);
  if (!minutes) return null;

  return {
    minutes: Math.round(minutes),
    distanceKm: distanceKm ? Math.round(distanceKm * 100) / 100 : undefined,
    steps: stepsGiven ? Math.round(stepsGiven) : undefined,
    calories: calculateCaloriesBurned({ userWeightKg: profile.weightKg, metValue: info.met, durationMinutes: minutes })
  };
}

export function toKm(value: number, unit: DistanceUnit) {
  return unit === "mi" ? value * KM_PER_MILE : value;
}

export function formatDistance(km: number, unit: DistanceUnit) {
  const value = unit === "mi" ? km / KM_PER_MILE : km;
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${unit}`;
}

export type ActivityTotals = { calories: number; minutes: number; distanceKm: number; steps: number; count: number };

export function activityTotals(logs: ActivityLogEntry[]): ActivityTotals {
  return logs.reduce<ActivityTotals>((sum, log) => ({
    calories: sum.calories + log.calories,
    minutes: sum.minutes + log.minutes,
    distanceKm: sum.distanceKm + (log.distanceKm ?? 0),
    steps: sum.steps + (log.steps ?? 0),
    count: sum.count + 1
  }), { calories: 0, minutes: 0, distanceKm: 0, steps: 0, count: 0 });
}

export function logsOn(logs: ActivityLogEntry[] | undefined, date: string) {
  return (logs ?? []).filter((log) => log.date === date);
}

// Logs from the 7 days ending on `today` (inclusive). Dates are YYYY-MM-DD strings, so they compare as text.
export function logsThisWeek(logs: ActivityLogEntry[] | undefined, today: string) {
  const [year, month, day] = today.split("-").map(Number);
  const start = new Date(year, month - 1, day - 6);
  const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
  return (logs ?? []).filter((log) => log.date >= startKey && log.date <= today);
}

function positive(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;
}
