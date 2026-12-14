"use client";

import { ActivityLogEntry, DailyCheckIn, DistanceUnit, FitGoalAccount, FitGoalState, FoodItem, FoodLogEntry, HydrationAdjustment, HydrationLogEntry, OnboardingProfile, PerformanceSummary, ProgressEntry } from "@/lib/types";
import { initialProgress, todayKey } from "@/lib/generators";
import { supabase } from "@/lib/supabase/client";

const key = "fitgoal-state";
const accountKey = "fitgoal-account";
let syncTimer: number | null = null;

function safeSetItem(storageKey: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, value);
  } catch {
    // Ignore private-browsing or storage quota errors so the UI keeps responding.
  }
}

function createGuestAccount(): FitGoalAccount {
  return {
    mode: "guest",
    guestId: crypto.randomUUID(),
    startedAt: new Date().toISOString()
  };
}

export function loadAccount(): FitGoalAccount {
  if (typeof window === "undefined") return createGuestAccount();
  try {
    const raw = window.localStorage.getItem(accountKey);
    if (!raw) {
      const account = createGuestAccount();
      safeSetItem(accountKey, JSON.stringify(account));
      return account;
    }
    return JSON.parse(raw) as FitGoalAccount;
  } catch {
    const account = createGuestAccount();
    safeSetItem(accountKey, JSON.stringify(account));
    return account;
  }
}

export function saveAccount(account: FitGoalAccount) {
  if (typeof window === "undefined") return account;
  safeSetItem(accountKey, JSON.stringify(account));
  const saved = loadState();
  if (saved) saveState({ ...saved, account });
  return account;
}

export function loadState(): FitGoalState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FitGoalState;
    if (!parsed || !parsed.profile) return null;
    return {
      ...parsed,
      account: parsed.account ?? loadAccount(),
      completedWorkoutDates: parsed.completedWorkoutDates ?? [],
      skippedDates: parsed.skippedDates ?? [],
      progress: parsed.progress ?? [],
      foodLogs: parsed.foodLogs ?? [],
      customFoods: parsed.customFoods ?? [],
      favoriteFoodIds: parsed.favoriteFoodIds ?? [],
      favoriteVideoIds: parsed.favoriteVideoIds ?? [],
      hydrationLogs: parsed.hydrationLogs ?? [],
      hydrationAdjustments: parsed.hydrationAdjustments ?? {},
      workoutSetProgress: parsed.workoutSetProgress ?? {},
      dailyCheckIns: parsed.dailyCheckIns ?? {}
    };
  } catch {
    return null;
  }
}

export function saveState(state: FitGoalState) {
  const next = { ...state, account: state.account ?? loadAccount(), updatedAt: new Date().toISOString() };
  safeSetItem(key, JSON.stringify(next));
  scheduleSyncToSupabase(next);
}

function scheduleSyncToSupabase(state: FitGoalState) {
  if (typeof window === "undefined" || !supabase || state.account?.mode !== "google") return;
  if (syncTimer !== null) window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    syncTimer = null;
    void syncStateToSupabase(state);
  }, 600);
}

export function createState(profile: OnboardingProfile): FitGoalState {
  const state = { account: loadAccount(), profile, completedWorkoutDates: [], skippedDates: [], progress: initialProgress(profile), foodLogs: [], customFoods: [], favoriteFoodIds: [], favoriteVideoIds: [], hydrationLogs: [], hydrationAdjustments: {} };
  saveState(state);
  return state;
}

// Change profile answers without resetting logs, progress or workout history.
export function updateProfile(state: FitGoalState, profile: OnboardingProfile) {
  const next = { ...state, profile };
  saveState(next);
  return next;
}

export function completeToday(state: FitGoalState) {
  const today = todayKey();
  const completedWorkoutDates = Array.from(new Set([...state.completedWorkoutDates, today]));
  const next = { ...state, completedWorkoutDates, skippedDates: state.skippedDates.filter((date) => date !== today) };
  saveState(next);
  return next;
}

export function skipToday(state: FitGoalState) {
  const today = todayKey();
  const skippedDates = Array.from(new Set([...state.skippedDates, today]));
  const next = { ...state, skippedDates, completedWorkoutDates: state.completedWorkoutDates.filter((date) => date !== today) };
  saveState(next);
  return next;
}

export function uncompleteToday(state: FitGoalState) {
  const today = todayKey();
  const next = { ...state, completedWorkoutDates: state.completedWorkoutDates.filter((date) => date !== today) };
  saveState(next);
  return next;
}

export function saveWorkoutSetProgress(state: FitGoalState, date: string, setsByExercise: Record<string, number>) {
  const next = {
    ...state,
    workoutSetProgress: {
      ...(state.workoutSetProgress ?? {}),
      [date]: setsByExercise
    }
  };
  saveState(next);
  return next;
}

export function saveDailyCheckIn(state: FitGoalState, date: string, checkIn: Omit<DailyCheckIn, "updatedAt">) {
  const next = {
    ...state,
    dailyCheckIns: {
      ...(state.dailyCheckIns ?? {}),
      [date]: { ...checkIn, updatedAt: new Date().toISOString() }
    }
  };
  saveState(next);
  return next;
}

export function addProgress(state: FitGoalState, entry: Omit<ProgressEntry, "id">) {
  const next = { ...state, progress: [{ ...entry, id: crypto.randomUUID() }, ...state.progress].sort((a, b) => b.date.localeCompare(a.date)) };
  saveState(next);
  return next;
}

export function updateProgressEntry(state: FitGoalState, updated: ProgressEntry) {
  const next = {
    ...state,
    progress: state.progress.map((entry) => entry.id === updated.id ? updated : entry).sort((a, b) => b.date.localeCompare(a.date))
  };
  saveState(next);
  return next;
}

export function deleteProgressEntry(state: FitGoalState, entryId: string) {
  const next = { ...state, progress: state.progress.filter((entry) => entry.id !== entryId) };
  saveState(next);
  return next;
}

export function addFoodLog(state: FitGoalState, entry: Omit<FoodLogEntry, "id">) {
  const next = { ...state, foodLogs: [{ ...entry, id: crypto.randomUUID() }, ...(state.foodLogs ?? [])] };
  saveState(next);
  return next;
}

export function convertPlannedFood(state: FitGoalState, entryId: string) {
  const next = {
    ...state,
    foodLogs: (state.foodLogs ?? []).map((entry) => entry.id === entryId ? { ...entry, status: "eaten" as const } : entry)
  };
  saveState(next);
  return next;
}

export function deleteFoodLog(state: FitGoalState, entryId: string) {
  const next = { ...state, foodLogs: (state.foodLogs ?? []).filter((entry) => entry.id !== entryId) };
  saveState(next);
  return next;
}

export function saveCustomFood(state: FitGoalState, food: FoodItem) {
  const customFoods = [food, ...(state.customFoods ?? []).filter((item) => item.id !== food.id)];
  const next = { ...state, customFoods };
  saveState(next);
  return next;
}

export function toggleFavoriteFood(state: FitGoalState, foodId: string) {
  const existing = new Set(state.favoriteFoodIds ?? []);
  if (existing.has(foodId)) existing.delete(foodId);
  else existing.add(foodId);
  const next = { ...state, favoriteFoodIds: Array.from(existing) };
  saveState(next);
  return next;
}

export function toggleFavoriteVideo(state: FitGoalState, videoId: string) {
  const existing = new Set(state.favoriteVideoIds ?? []);
  if (existing.has(videoId)) existing.delete(videoId);
  else existing.add(videoId);
  const next = { ...state, favoriteVideoIds: Array.from(existing) };
  saveState(next);
  return next;
}

export function addHydrationLog(state: FitGoalState, entry: Omit<HydrationLogEntry, "id">) {
  const next = { ...state, hydrationLogs: [{ ...entry, id: crypto.randomUUID() }, ...(state.hydrationLogs ?? [])] };
  saveState(next);
  return next;
}

export function addActivityLog(state: FitGoalState, entry: Omit<ActivityLogEntry, "id" | "loggedAt">) {
  const log: ActivityLogEntry = { ...entry, id: crypto.randomUUID(), loggedAt: new Date().toISOString() };
  const next = { ...state, activityLogs: [log, ...(state.activityLogs ?? [])] };
  saveState(next);
  return next;
}

export function deleteActivityLog(state: FitGoalState, entryId: string) {
  const next = { ...state, activityLogs: (state.activityLogs ?? []).filter((entry) => entry.id !== entryId) };
  saveState(next);
  return next;
}

export function setDistanceUnit(state: FitGoalState, distanceUnit: DistanceUnit) {
  const next = { ...state, distanceUnit };
  saveState(next);
  return next;
}

export function deleteHydrationLog(state: FitGoalState, entryId: string) {
  const next = { ...state, hydrationLogs: (state.hydrationLogs ?? []).filter((entry) => entry.id !== entryId) };
  saveState(next);
  return next;
}

export function toggleHydrationAdjustment(state: FitGoalState, date: string, adjustment: HydrationAdjustment) {
  const existing = new Set(state.hydrationAdjustments?.[date] ?? []);
  if (existing.has(adjustment)) existing.delete(adjustment);
  else existing.add(adjustment);
  const next = {
    ...state,
    hydrationAdjustments: {
      ...(state.hydrationAdjustments ?? {}),
      [date]: Array.from(existing)
    }
  };
  saveState(next);
  return next;
}

export function performanceSummary(state: FitGoalState): PerformanceSummary {
  const foodLogs = state.foodLogs ?? [];
  const eatenLogs = foodLogs.filter((entry) => entry.status === "eaten");
  const uniqueFoodDays = Array.from(new Set(eatenLogs.map((entry) => entry.date)));
  const latestProgress = state.progress[0];
  const calories = eatenLogs.reduce((sum, entry) => sum + entry.calories, 0);
  const protein = eatenLogs.reduce((sum, entry) => sum + entry.protein, 0);

  return {
    totalFoodLogs: foodLogs.length,
    totalHydrationLogs: (state.hydrationLogs ?? []).length,
    workoutsCompleted: state.completedWorkoutDates.length,
    currentWeightKg: latestProgress?.weightKg ?? state.profile.weightKg,
    latestWaistCm: latestProgress?.waistCm ?? Math.round(state.profile.heightCm * 0.48),
    averageCaloriesLogged: uniqueFoodDays.length ? Math.round(calories / uniqueFoodDays.length) : 0,
    averageProteinLogged: uniqueFoodDays.length ? Math.round(protein / uniqueFoodDays.length) : 0,
    lastActiveDate: todayKey()
  };
}

async function syncStateToSupabase(state: FitGoalState) {
  if (!supabase || state.account?.mode !== "google") return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("user_state_snapshots").upsert({
    user_id: data.user.id,
    state,
    performance_summary: performanceSummary(state),
    updated_at: new Date().toISOString()
  });
}

function unionById<T extends { id: string }>(primary: T[] = [], secondary: T[] = []) {
  const seen = new Set(primary.map((item) => item.id));
  return [...primary, ...secondary.filter((item) => !seen.has(item.id))];
}

function unionStrings(a: string[] = [], b: string[] = []) {
  return Array.from(new Set([...a, ...b]));
}

// Combine two copies without losing anything: used the first time a browser's data meets an account's data.
function mergeStates(newer: FitGoalState, older: FitGoalState): FitGoalState {
  const adjustments: Record<string, HydrationAdjustment[]> = { ...(older.hydrationAdjustments ?? {}) };
  for (const [date, values] of Object.entries(newer.hydrationAdjustments ?? {})) {
    adjustments[date] = Array.from(new Set([...(adjustments[date] ?? []), ...values]));
  }
  return {
    ...older,
    ...newer,
    completedWorkoutDates: unionStrings(newer.completedWorkoutDates, older.completedWorkoutDates),
    skippedDates: unionStrings(newer.skippedDates, older.skippedDates),
    progress: unionById(newer.progress, older.progress).sort((a, b) => b.date.localeCompare(a.date)),
    foodLogs: unionById(newer.foodLogs, older.foodLogs),
    customFoods: unionById(newer.customFoods, older.customFoods),
    favoriteFoodIds: unionStrings(newer.favoriteFoodIds, older.favoriteFoodIds),
    favoriteVideoIds: unionStrings(newer.favoriteVideoIds, older.favoriteVideoIds),
    hydrationLogs: unionById(newer.hydrationLogs, older.hydrationLogs),
    activityLogs: unionById(newer.activityLogs, older.activityLogs),
    hydrationAdjustments: adjustments,
    workoutSetProgress: { ...(older.workoutSetProgress ?? {}), ...(newer.workoutSetProgress ?? {}) },
    dailyCheckIns: { ...(older.dailyCheckIns ?? {}), ...(newer.dailyCheckIns ?? {}) }
  };
}

export type CloudRestoreResult = { state: FitGoalState | null; restored: boolean };

// Bring the signed-in user's saved copy onto this device.
// - Nothing on this device: use the account copy.
// - This device already belongs to the same account: keep whichever copy was saved last.
// - Guest data on this device meeting an account for the first time: merge both, losing nothing.
export async function restoreFromCloud(account: FitGoalAccount): Promise<CloudRestoreResult> {
  const local = loadState();
  if (!supabase || account.mode !== "google" || !account.userId) return { state: local, restored: false };

  const { data, error } = await supabase
    .from("user_state_snapshots")
    .select("state, updated_at")
    .eq("user_id", account.userId)
    .maybeSingle();
  if (error || !data?.state) return { state: local, restored: false };

  const cloud = { ...(data.state as FitGoalState), updatedAt: (data.state as FitGoalState).updatedAt ?? data.updated_at };
  let next: FitGoalState;
  if (!local) {
    next = cloud;
  } else if (local.account?.mode === "google" && local.account.userId === account.userId) {
    const localTime = Date.parse(local.updatedAt ?? "") || 0;
    const cloudTime = Date.parse(cloud.updatedAt ?? "") || 0;
    if (localTime >= cloudTime) return { state: local, restored: false };
    next = cloud;
  } else {
    next = mergeStates(local, cloud);
  }

  const withAccount = { ...next, account };
  saveState(withAccount);
  return { state: loadState(), restored: true };
}

// For a signed-in Google user: link this browser to the account and bring their saved data here.
// Returns null when nobody is signed in (or Supabase is not configured).
export async function linkSignedInUser(): Promise<{ account: FitGoalAccount; state: FitGoalState | null; restored: boolean } | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const previous = loadState();
  const account: FitGoalAccount = {
    mode: "google",
    userId: data.user.id,
    email: data.user.email ?? undefined,
    name: data.user.user_metadata?.full_name ?? data.user.user_metadata?.name,
    startedAt: previous?.account?.startedAt ?? new Date().toISOString(),
    lastSyncedAt: new Date().toISOString()
  };
  // Restore before saving anything, so this browser's copy can't overwrite the account's copy first.
  const result = await restoreFromCloud(account);
  saveAccount(account);
  return { account, state: loadState(), restored: result.restored };
}