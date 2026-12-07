import type { ActivityLevel, OnboardingProfile } from "@/lib/types";

// One calorie calculator for every screen.
// Budget model: resting burn x everyday-activity factor (NOT including workouts),
// adjusted for the goal, then exercise is added on top only once it is actually done.

const lifestyleFactors: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  active: 1.55,
  "very-active": 1.725
};

export const activityLevelLabels: Record<ActivityLevel, string> = {
  sedentary: "Mostly sitting",
  light: "On my feet some",
  active: "On my feet a lot",
  "very-active": "Physical job"
};

type CalorieBurnInput = {
  userWeightKg: number;
  metValue: number;
  durationMinutes: number;
};

// Net exercise calories: MET minus the 1 MET you would burn anyway at rest.
export function calculateCaloriesBurned({ userWeightKg, metValue, durationMinutes }: CalorieBurnInput) {
  const netMet = Math.max(0, metValue - 1);
  return Math.round((netMet * userWeightKg * durationMinutes) / 60);
}

// Mifflin-St Jeor resting burn. Without a recorded sex, use the midpoint of the two formulas.
export function restingCalories(profile: Pick<OnboardingProfile, "weightKg" | "heightCm" | "age" | "sex">) {
  const sexOffset = profile.sex === "female" ? -161 : profile.sex === "male" ? 5 : -78;
  return 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset;
}

export function maintenanceCalories(profile: OnboardingProfile) {
  const factor = lifestyleFactors[profile.activityLevel ?? "light"];
  return roundTo25(restingCalories(profile) * factor);
}

// Lowest daily intake the app will suggest without medical supervision.
export function calorieFloor(profile: Pick<OnboardingProfile, "sex">) {
  return profile.sex === "female" ? 1200 : profile.sex === "male" ? 1500 : 1350;
}

export function isFatLossGoal(goal: OnboardingProfile["goal"]) {
  return goal === "fat-loss" || goal === "belly-fat-reduction";
}

// Daily intake target before any exercise is added.
export function dailyCalorieTarget(profile: OnboardingProfile) {
  const maintenance = maintenanceCalories(profile);
  // Under-18s get maintenance only: no deficit or surplus targets for growing bodies.
  if (profile.age < 18) return maintenance;
  if (isFatLossGoal(profile.goal)) return Math.max(calorieFloor(profile), roundTo25(maintenance * 0.8));
  if (profile.goal === "muscle-gain") return roundTo25(maintenance * 1.1);
  return maintenance;
}

export function profileNeedsCalorieDetails(profile: OnboardingProfile) {
  return !profile.sex || !profile.activityLevel;
}

export function dailyCalorieBudget({ target, exerciseBurned, eaten, planned }: { target: number; exerciseBurned: number; eaten: number; planned: number }) {
  const budget = target + exerciseBurned;
  const left = budget - eaten - planned;
  return { budget, left };
}

export function deficitStatus({ maintenance, caloriesConsumed, workoutCaloriesBurned, targetDeficit }: { maintenance: number; caloriesConsumed: number; workoutCaloriesBurned: number; targetDeficit: number }) {
  const netCalories = caloriesConsumed - workoutCaloriesBurned;
  const deficit = maintenance - netCalories;
  const remainingDeficit = targetDeficit - deficit;

  if (remainingDeficit <= -100) {
    return {
      netCalories,
      deficit,
      remainingDeficit,
      status: `You have exceeded your target by ${Math.abs(remainingDeficit)} calories`
    };
  }

  if (remainingDeficit <= 0) {
    return {
      netCalories,
      deficit,
      remainingDeficit,
      status: "You are on track"
    };
  }

  return {
    netCalories,
    deficit,
    remainingDeficit,
    status: `You need to burn or save ${remainingDeficit} more calories`
  };
}

function roundTo25(value: number) {
  return Math.round(value / 25) * 25;
}
