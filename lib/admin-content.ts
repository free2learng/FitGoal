"use client";

import { supabase } from "@/lib/supabase/client";
import type { FoodItem, ProgramExercise, WorkoutProgram } from "@/lib/types";

// Content that admins add or edit in /admin lives in Supabase. The app ships with built-in
// foods and programs; these helpers fetch the admin's rows and lay them over the built-in ones.
// If Supabase is unreachable the app simply keeps using the built-in content.

export async function loadAdminFoods(): Promise<FoodItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("nutrition_foods").select("*").order("name").limit(500);
  if (error || !data) return [];
  return data.map((row: any): FoodItem => ({
    id: row.id,
    name: row.name,
    category: row.category,
    subcategory: row.subcategory ?? "general",
    servingSize: Number(row.serving_size ?? 1),
    servingUnit: row.serving_unit ?? "serving",
    calories: Number(row.calories ?? 0),
    protein: Number(row.protein ?? 0),
    carbs: Number(row.carbs ?? 0),
    fats: Number(row.fats ?? 0),
    sugar: Number(row.sugar ?? 0),
    fibre: Number(row.fibre ?? 0),
    sodium: Number(row.sodium ?? 0),
    caffeineMg: row.caffeine_mg ?? undefined,
    vitamins: row.vitamins ?? [],
    minerals: row.minerals ?? [],
    tags: row.tags ?? [],
    synonyms: row.synonyms ?? [],
    commonServingOptions: Array.isArray(row.common_serving_options) && row.common_serving_options.length
      ? row.common_serving_options
      : [{ label: "1 serving", multiplier: 1 }],
    preparationMethod: row.preparation_method ?? "standard",
    isDrink: Boolean(row.is_drink),
    isCustom: false,
    source: row.source ?? "seed",
    verifiedStatus: row.verified_status ?? "estimated",
    fitnessBenefit: row.fitness_benefit ?? "",
    mealUse: row.meal_use ?? ""
  }));
}

// Built-in foods first, with any admin food that has the same id replacing it; new admin foods are added.
export function mergeFoods(builtIn: FoodItem[], admin: FoodItem[]) {
  const adminById = new Map(admin.map((food) => [food.id, food]));
  const merged = builtIn.map((food) => adminById.get(food.id) ?? food);
  const builtInIds = new Set(builtIn.map((food) => food.id));
  return [...merged, ...admin.filter((food) => !builtInIds.has(food.id))];
}

export async function loadAdminProgram(builtIn: WorkoutProgram): Promise<WorkoutProgram> {
  if (!supabase) return builtIn;
  const [programResult, exerciseResult] = await Promise.all([
    supabase.from("workout_programs").select("*").eq("id", builtIn.id).maybeSingle(),
    supabase.from("exercise_library").select("*").eq("program_id", builtIn.id)
  ]);
  const row: any = programResult.error ? null : programResult.data;
  const adminExercises: ProgramExercise[] = exerciseResult.error || !exerciseResult.data ? [] : exerciseResult.data.map((item: any): ProgramExercise => ({
    id: item.id,
    name: item.name,
    sets: Number(item.sets ?? 1),
    reps: String(item.reps ?? "10"),
    restSeconds: Number(item.rest_seconds ?? 45),
    tutorialUrl: item.demo_video_url ?? "",
    animationUrl: item.animation_url ?? undefined,
    difficulty: ["beginner", "moderate", "challenging"].includes(item.difficulty) ? item.difficulty : "beginner",
    targetMuscles: item.target_muscles ?? [],
    instructions: item.instructions ?? [],
    commonMistakes: item.common_mistakes ?? [],
    beginnerTips: item.beginner_tips ?? [],
    metValue: Number(item.met_value ?? 3),
    durationMinutesPerSet: Number(item.duration_minutes_per_set ?? 1)
  }));

  // An admin exercise with the same name as a built-in one replaces it; others are added at the end.
  const adminByName = new Map(adminExercises.map((exercise) => [exercise.name.trim().toLowerCase(), exercise]));
  const exercises = builtIn.exercises.map((exercise) => adminByName.get(exercise.name.trim().toLowerCase()) ?? exercise);
  const builtInNames = new Set(builtIn.exercises.map((exercise) => exercise.name.trim().toLowerCase()));
  exercises.push(...adminExercises.filter((exercise) => !builtInNames.has(exercise.name.trim().toLowerCase())));

  return {
    ...builtIn,
    title: row?.title || builtIn.title,
    subtitle: row?.subtitle || builtIn.subtitle,
    targetDailyDeficit: row?.target_daily_deficit ?? builtIn.targetDailyDeficit,
    weeklyFatLossEstimateKg: row?.weekly_fat_loss_estimate || builtIn.weeklyFatLossEstimateKg,
    safetyNote: row?.safety_note || builtIn.safetyNote,
    exercises
  };
}
