"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Check, Coffee, Heart, Plus, Star, Trash2, Utensils, Wand2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NumberStepper } from "@/components/NumberStepper";
import { FoodLogButton, FoodSearchCard, HeroCard, ToastNotification } from "@/components/PremiumUI";
import { proteinTarget, todayKey } from "@/lib/generators";
import { calculateProteinPerMeal, foodLogTotals, foodToLogBase, mealProteinStatus, mealTotalsByType, scaleFoodLog, searchFoods } from "@/lib/nutrition";
import { loadAdminFoods, mergeFoods } from "@/lib/admin-content";
import { mealTemplates, nutritionFoods } from "@/lib/program-data";
import { addFoodLog, convertPlannedFood, deleteFoodLog, loadState, saveCustomFood, toggleFavoriteFood } from "@/lib/storage";
import { FitGoalState, FoodCategory, FoodItem, FoodLogEntry, FoodLogStatus, MealType } from "@/lib/types";

const categoryChips: { id: "all" | FoodCategory | string; label: string }[] = [
  { id: "all", label: "All" },
  { id: "drinks", label: "Drinks" },
  { id: "tea", label: "Tea" },
  { id: "coffee", label: "Coffee" },
  { id: "milk", label: "Milk" },
  { id: "plant-based milk", label: "Plant milk" },
  { id: "protein", label: "Protein" },
  { id: "vegetables", label: "Vegetables" },
  { id: "fruits", label: "Fruits" },
  { id: "dairy", label: "Dairy" },
  { id: "chicken", label: "Chicken" },
  { id: "lamb", label: "Lamb" },
  { id: "pork", label: "Pork" },
  { id: "seafood", label: "Seafood" },
  { id: "eggs", label: "Eggs" },
  { id: "meat", label: "Meat" },
  { id: "fish", label: "Fish" },
  { id: "grains", label: "Grains" },
  { id: "bread", label: "Bread" },
  { id: "rice-dishes", label: "Rice dishes" },
  { id: "pasta", label: "Pasta" },
  { id: "noodles", label: "Noodles" },
  { id: "sauces", label: "Sauces" },
  { id: "snacks", label: "Snacks" },
  { id: "desserts", label: "Desserts" },
  { id: "cultural-foods", label: "Cultural meals" },
  { id: "restaurant-meals", label: "Restaurant" },
  { id: "fast-food", label: "Fast food" }
];

const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack", "drink", "post-workout"];
const customFoodCategories: FoodCategory[] = [
  "drinks",
  "protein",
  "carbs",
  "healthy-fats",
  "meat",
  "fish",
  "vegetables",
  "fruits",
  "grains",
  "bread",
  "rice-dishes",
  "pasta",
  "noodles",
  "soups",
  "sauces",
  "snacks",
  "desserts",
  "fast-food",
  "restaurant-meals",
  "cultural-foods",
  "supplements"
];

export default function FoodLibraryPage() {
  const [state, setState] = useState<FitGoalState | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [selectedFood, setSelectedFood] = useState<FoodItem>(nutritionFoods[0]);
  const [mealType, setMealType] = useState<MealType>("breakfast");
  const [status, setStatus] = useState<FoodLogStatus>("eaten");
  const [servingMultiplier, setServingMultiplier] = useState(1);
  const [customOpen, setCustomOpen] = useState(false);
  const [comboOpen, setComboOpen] = useState(false);
  const [comboIds, setComboIds] = useState<string[]>([]);
  const [loggedFoods, setLoggedFoods] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Foods added or edited by an admin in /admin (empty until they load, or if Supabase is unreachable).
  const [adminFoods, setAdminFoods] = useState<FoodItem[]>([]);

  useEffect(() => {
    setState(loadState());
    void loadAdminFoods().then(setAdminFoods);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const today = todayKey();
  const allFoods = useMemo(() => [...mergeFoods(nutritionFoods, adminFoods), ...(state?.customFoods ?? [])], [adminFoods, state?.customFoods]);
  const todaysLogs = (state?.foodLogs ?? []).filter((entry) => entry.date === today);
  const eatenLogs = todaysLogs.filter((entry) => entry.status === "eaten");
  const plannedLogs = todaysLogs.filter((entry) => entry.status === "planned");
  const topLoggedFoods = todaysLogs.slice(0, 5);
  // Per-meal protein check for main meals (snacks and drinks are not rated).
  const proteinPerMeal = state ? calculateProteinPerMeal({ dailyProteinGoal: proteinTarget(state.profile), mealsPerDay: 4 }) : 0;
  const mealRatings = state
    ? mealTotalsByType(todaysLogs.filter((entry) => entry.status === "eaten"), ["breakfast", "lunch", "dinner", "post-workout"])
      .filter((meal) => meal.count > 0)
      .map((meal) => ({ ...meal, status: mealProteinStatus(meal.totals.protein, proteinPerMeal) }))
    : [];
  const eatenTotals = foodLogTotals(eatenLogs);
  const plannedTotals = foodLogTotals(plannedLogs);
  const favoriteIds = state?.favoriteFoodIds ?? [];
  const favoriteFoods = allFoods.filter((food) => favoriteIds.includes(food.id));
  const commonDrinks = allFoods.filter((food) => food.isDrink).slice(0, 12);
  const recentNames = Array.from(new Set([...(state?.foodLogs ?? [])].reverse().map((entry) => entry.foodName))).slice(0, 8);
  const recentFoods = recentNames.map((name) => allFoods.find((food) => food.name === name)).filter(Boolean) as FoodItem[];
  const mostLoggedFoods = Object.entries((state?.foodLogs ?? []).reduce<Record<string, number>>((counts, entry) => {
    counts[entry.foodName] = (counts[entry.foodName] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name]) => allFoods.find((food) => food.name === name)).filter(Boolean) as FoodItem[];
  const filteredFoods = searchFoods(allFoods, query, category).slice(0, 80);
  const searchDropdownFoods = query.trim() ? filteredFoods.slice(0, 12) : [];
  const browseFoods = query.trim() ? [] : filteredFoods.slice(0, 24);
  const comboCandidates = query
    ? searchFoods(allFoods, query, category).slice(0, 30)
    : allFoods.filter((food) => [
      "black-tea",
      "whole-milk",
      "semi-skimmed-milk",
      "sugar",
      "boiled-egg",
      "omelette",
      "egg-whites",
      "olive-oil",
      "butter",
      "cheddar-cheese",
      "mixed-vegetables",
      "wholegrain-bread",
      "rice",
      "chicken-breast",
      "tuna",
      "biscuits"
    ].includes(food.id));

  function updateState(next: FitGoalState) {
    setState(next);
  }

  function pickFood(food: FoodItem) {
    setSelectedFood(food);
    setServingMultiplier(1);
  }

  function logKey(food: FoodItem, override?: { status?: FoodLogStatus; mealType?: MealType }) {
    return `${food.id}-${override?.status ?? status}-${override?.mealType ?? (food.isDrink ? "drink" : mealType)}`;
  }

  function recentlyLogged(food: FoodItem, override?: { status?: FoodLogStatus; mealType?: MealType }) {
    return (loggedFoods[logKey(food, override)] ?? 0) > Date.now();
  }

  function logFood(food: FoodItem, override?: { status?: FoodLogStatus; mealType?: MealType; multiplier?: number; source?: FoodLogEntry["source"] }) {
    if (!state) return;
    const key = logKey(food, override);
    if ((loggedFoods[key] ?? 0) > Date.now()) return;
    const finalMealType = override?.mealType ?? (food.isDrink ? "drink" : mealType);
    const finalStatus = override?.status ?? status;
    const scaled = scaleFoodLog({
      date: today,
      status: finalStatus,
      mealType: finalMealType,
      servingMultiplier: override?.multiplier ?? servingMultiplier,
      ...foodToLogBase(food),
      source: override?.source ?? foodToLogBase(food).source
    });
    updateState(addFoodLog(state, scaled));
    setLoggedFoods((current) => ({ ...current, [key]: Date.now() + 2000 }));
    setToast(`${food.name} logged to ${finalMealType}`);
    if (typeof window !== "undefined" && "navigator" in window && "vibrate" in window.navigator) {
      window.navigator.vibrate?.(20);
    }
    window.setTimeout(() => {
      setLoggedFoods((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }, 2000);
  }

  function logTemplate(templateId: string) {
    const template = mealTemplates.find((item) => item.id === templateId);
    if (!template || !state) return;
    const foods = template.ingredientFoodIds.map((id) => allFoods.find((food) => food.id === id)).filter(Boolean) as FoodItem[];
    if (!foods.length) return;
    const combined = combineFoods(template.name, foods, template.tags);
    const scaled = scaleFoodLog({ date: today, status, mealType: template.mealType, servingMultiplier: 1, ...foodToLogBase(combined), source: "template" });
    updateState(addFoodLog(state, scaled));
    setToast(`${template.name} logged to ${template.mealType}`);
  }

  function logCombination() {
    if (!state) return;
    const foods = comboIds.map((id) => allFoods.find((food) => food.id === id)).filter(Boolean) as FoodItem[];
    if (!foods.length) return;
    const combined = combineFoods(foods.map((food) => food.name).join(" + "), foods, ["combination"]);
    const scaled = scaleFoodLog({ date: today, status, mealType, servingMultiplier: 1, ...foodToLogBase(combined), source: "combination" });
    updateState(addFoodLog(state, scaled));
    setComboIds([]);
    setComboOpen(false);
    setToast(`Combination logged to ${mealType}`);
  }

  function logCustomFood(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state) return;
    const form = new FormData(event.currentTarget);
    const customFood: FoodItem = {
      id: `custom-${crypto.randomUUID()}`,
      name: String(form.get("name")),
      category: String(form.get("category")) as FoodCategory,
      subcategory: String(form.get("subcategory") || "custom"),
      servingSize: Number(form.get("servingSize") || 1),
      servingUnit: String(form.get("servingUnit") || "serving"),
      calories: Number(form.get("calories") || 0),
      protein: Number(form.get("protein") || 0),
      carbs: Number(form.get("carbs") || 0),
      fats: Number(form.get("fats") || 0),
      sugar: Number(form.get("sugar") || 0),
      fibre: Number(form.get("fibre") || 0),
      sodium: Number(form.get("sodium") || 0),
      caffeineMg: Number(form.get("caffeineMg") || 0) || undefined,
      vitamins: splitList(String(form.get("vitamins") || "")),
      minerals: splitList(String(form.get("minerals") || "")),
      tags: splitList(String(form.get("tags") || "custom")),
      synonyms: [],
      commonServingOptions: [{ label: "1 serving", multiplier: 1 }, { label: "1/2 serving", multiplier: 0.5 }, { label: "2 servings", multiplier: 2 }],
      preparationMethod: String(form.get("preparationMethod") || "custom"),
      isDrink: form.get("isDrink") === "on",
      isCustom: true,
      source: "custom",
      verifiedStatus: "user",
      fitnessBenefit: "Custom food saved by you.",
      mealUse: "Reuse from your personal food library."
    };
    const withCustom = saveCustomFood(state, customFood);
    updateState(withCustom);
    const scaled = scaleFoodLog({ date: today, status: String(form.get("status")) as FoodLogStatus, mealType: String(form.get("mealType")) as MealType, servingMultiplier: Number(form.get("servings") || 1), ...foodToLogBase(customFood), source: "custom" });
    updateState(addFoodLog(withCustom, scaled));
    event.currentTarget.reset();
    setCustomOpen(false);
    setToast(`${customFood.name} saved and logged`);
  }

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <HeroCard
          eyebrow="Food studio"
          title="Log it fast."
          body="Search, tap, done. Your dashboard updates the second you log a meal or drink."
          tone="secondary"
          icon={<Utensils size={24} />}
          action={
            <Link href="/nutrition/meal-plan" className="inline-flex h-12 items-center justify-center gap-2 rounded-[20px] bg-white px-5 text-sm font-black text-fit-ink transition-transform active:scale-95">
              See my 7-day meal plan
            </Link>
          }
        />

        <FoodSearchCard query={query} onQueryChange={setQuery}>
            {query.trim() && (
              <div className="absolute left-4 right-4 top-[4.75rem] z-20 max-h-96 overflow-y-auto rounded-[28px] border border-fit-border bg-fit-surfaceElevated p-2 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-fit-darkElevated">
                {searchDropdownFoods.length === 0 ? (
                  <p className="p-3 text-sm font-bold text-fit-mutedText">No match yet. Add it as a custom food below.</p>
                ) : searchDropdownFoods.map((food) => (
                  <FoodDropdownRow
                    key={food.id}
                    food={food}
                    logged={recentlyLogged(food)}
                    disabled={!state || recentlyLogged(food)}
                    onPick={() => pickFood(food)}
                    onLog={(quantity) => logFood(food, { multiplier: quantity })}
                  />
                ))}
              </div>
            )}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {categoryChips.map((chip) => (
              <button key={chip.id} type="button" onClick={() => setCategory(chip.id)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-black transition-transform active:scale-95 ${category === chip.id ? "bg-fit-text text-white dark:bg-white dark:text-fit-bg" : "bg-fit-muted text-fit-mutedText dark:bg-white/5 dark:text-white/60"}`}>
                {chip.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label>
              <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">Serving</span>
              <select value={servingMultiplier} onChange={(event) => setServingMultiplier(Number(event.target.value))} className="h-12 w-full rounded-[20px] border border-fit-border bg-fit-muted px-3 text-sm font-bold outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5">
                {selectedFood.commonServingOptions.map((option) => <option key={option.label} value={option.multiplier}>{option.label}</option>)}
              </select>
            </label>
            <NumberStepper
              label="Quantity"
              value={servingMultiplier}
              onChange={setServingMultiplier}
              min={0.25}
              max={20}
              step={0.25}
              helperText="Use + and - for how many servings you want to log."
              presets={[0.5, 1, 2]}
            />
            <label>
              <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">Meal type</span>
              <select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)} className="h-12 w-full rounded-[20px] border border-fit-border bg-fit-muted px-3 text-sm font-bold outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5">
                {mealTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setStatus("eaten")} className={`h-12 rounded-[20px] text-sm font-black transition-transform active:scale-95 ${status === "eaten" ? "bg-fit-success text-fit-ink" : "border border-fit-border text-fit-text dark:border-white/10 dark:text-white"}`}>Eaten</button>
            <button type="button" onClick={() => setStatus("planned")} className={`h-12 rounded-[20px] text-sm font-black transition-transform active:scale-95 ${status === "planned" ? "bg-fit-accent text-fit-ink" : "border border-fit-border text-fit-text dark:border-white/10 dark:text-white"}`}>Planned</button>
          </div>
        </FoodSearchCard>

        <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
          <h2 className="text-2xl font-black text-fit-text dark:text-white">Today&apos;s food</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs font-black min-[360px]:grid-cols-4">
            <Macro label="Cal" value={foodLogTotals(todaysLogs).calories} />
            <Macro label="Pro" value={`${foodLogTotals(todaysLogs).protein}g`} />
            <Macro label="Carbs" value={`${foodLogTotals(todaysLogs).carbs}g`} />
            <Macro label="Fats" value={`${foodLogTotals(todaysLogs).fats}g`} />
          </div>
          {mealRatings.length > 0 && (
            <ul className="mt-3 space-y-1.5" aria-label="Protein by meal">
              {mealRatings.map((meal) => (
                <li key={meal.mealType} className="flex items-center justify-between gap-2 rounded-[18px] bg-fit-muted px-3 py-2 text-xs font-black dark:bg-white/5">
                  <span className="capitalize text-fit-text dark:text-white">{meal.mealType.replace("-", " ")} · {meal.totals.protein} g protein</span>
                  <span className={meal.status === "Low protein meal" ? "text-fit-mutedText" : "text-fit-primary"}>{meal.status}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 space-y-2">
            {topLoggedFoods.length === 0 ? (
              <p className="rounded-[22px] bg-fit-muted p-3 text-sm font-semibold text-fit-mutedText dark:bg-white/5">Logged foods will appear here immediately.</p>
            ) : topLoggedFoods.map((log) => (
              <div key={log.id} className="animate-success-pop rounded-[24px] bg-fit-success/15 p-3">
                <p className="font-black text-fit-text dark:text-white">{log.foodName}</p>
                <p className="text-sm text-fit-mutedText">{log.mealType} - {log.calories} cal - {log.protein}g protein</p>
              </div>
            ))}
          </div>
        </article>

        <FoodRail title="Recently logged" foods={recentFoods} onPick={pickFood} onLog={logFood} isLogged={recentlyLogged} state={state} onState={updateState} empty="No recent foods yet." />
        <FoodRail title="Smart suggestions" icon={<Wand2 size={17} />} foods={favoriteFoods.length ? favoriteFoods : commonDrinks.slice(0, 6)} onPick={pickFood} onLog={logFood} isLogged={recentlyLogged} state={state} onState={updateState} empty="Tap the star on foods to teach FitGoal." />
        <FoodRail title="Popular today" icon={<Coffee size={17} />} foods={mostLoggedFoods.length ? mostLoggedFoods : commonDrinks} onPick={pickFood} onLog={logFood} isLogged={recentlyLogged} state={state} onState={updateState} empty="Popular foods will appear here." />
        <FoodRail title="Favourites" icon={<Heart size={17} />} foods={favoriteFoods} onPick={pickFood} onLog={logFood} isLogged={recentlyLogged} state={state} onState={updateState} empty="Tap the star on a food to favourite it." />

        {!query.trim() && (
          <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
            <h2 className="text-2xl font-black text-fit-text dark:text-white">Build your meal</h2>
            <p className="mt-1 text-sm font-bold text-fit-mutedText">Search above for a shorter dropdown when logging a specific food.</p>
            <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
              {browseFoods.map((food) => (
                <FoodSearchRow key={food.id} food={food} selected={selectedFood.id === food.id} favorite={favoriteIds.includes(food.id)} logged={recentlyLogged(food)} onPick={pickFood} onLog={logFood} state={state} onState={updateState} />
              ))}
            </div>
          </article>
        )}

        <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
          <h2 className="text-xl font-black text-fit-text dark:text-white">Meal templates</h2>
          <div className="mt-3 grid gap-2">
            {mealTemplates.map((template) => (
              <button key={template.id} onClick={() => logTemplate(template.id)} disabled={!state} className="rounded-[22px] bg-fit-muted p-3 text-left transition-transform active:scale-[0.98] disabled:opacity-50 dark:bg-white/5">
                <span className="block font-black text-fit-text dark:text-white">{template.name}</span>
                <span className="text-sm font-semibold text-fit-mutedText">{template.description}</span>
              </button>
            ))}
          </div>
        </article>

        <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
          <button onClick={() => setComboOpen(!comboOpen)} className="flex w-full items-center justify-between text-left">
            <span>
              <span className="block text-sm font-bold text-fit-primary">Food combinations</span>
              <span className="text-xl font-black text-fit-text dark:text-white">Build from ingredients</span>
            </span>
            <Plus size={20} />
          </button>
          {comboOpen && (
            <div className="mt-4 space-y-3">
              <p className="text-sm font-semibold leading-6 text-fit-mutedText">Examples: tea with milk and sugar, or omelette with eggs, oil, vegetables and cheese.</p>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-[22px] bg-fit-muted p-2 dark:bg-white/5">
                {comboCandidates.map((food) => (
                  <label key={food.id} className="flex items-center gap-3 rounded-[18px] bg-fit-surfaceElevated p-3 dark:bg-fit-darkElevated">
                    <input type="checkbox" checked={comboIds.includes(food.id)} onChange={() => setComboIds((ids) => ids.includes(food.id) ? ids.filter((id) => id !== food.id) : [...ids, food.id])} />
                    <span>
                      <span className="block font-black text-fit-text dark:text-white">{food.name}</span>
                      <span className="text-xs text-fit-mutedText">{food.calories} cal - {food.servingSize}{food.servingUnit}</span>
                    </span>
                  </label>
                ))}
              </div>
              <button onClick={logCombination} disabled={!state || comboIds.length === 0} className="h-12 w-full rounded-[20px] bg-fit-text text-sm font-black text-white transition-transform active:scale-95 disabled:opacity-50 dark:bg-white dark:text-fit-bg">Log combination</button>
            </div>
          )}
        </article>

        <CustomFoodForm open={customOpen} setOpen={setCustomOpen} onSubmit={logCustomFood} />

        <LogSummary title="Eaten today" logs={eatenLogs} totals={eatenTotals} state={state} onChange={updateState} />
        <LogSummary title="Planned later" logs={plannedLogs} totals={plannedTotals} state={state} onChange={updateState} planned />
        {toast && <ToastNotification message={toast} />}
      </section>
    </AppShell>
  );
}

function FoodRail({ title, icon, foods, onPick, onLog, isLogged, state, onState, empty = "Nothing here yet." }: { title: string; icon?: React.ReactNode; foods: FoodItem[]; onPick: (food: FoodItem) => void; onLog: (food: FoodItem) => void; isLogged: (food: FoodItem) => boolean; state: FitGoalState | null; onState: (state: FitGoalState) => void; empty?: string }) {
  return (
    <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
      <h2 className="flex items-center gap-2 text-xl font-black text-fit-text dark:text-white">{icon}{title}</h2>
      {foods.length === 0 ? <p className="mt-2 text-sm font-semibold text-fit-mutedText">{empty}</p> : (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {foods.map((food) => (
            <FoodChip key={food.id} food={food} logged={isLogged(food)} onPick={onPick} onLog={onLog} state={state} onState={onState} />
          ))}
        </div>
      )}
    </article>
  );
}

function FoodChip({ food, logged, onPick, onLog, state, onState }: { food: FoodItem; logged: boolean; onPick: (food: FoodItem) => void; onLog: (food: FoodItem) => void; state: FitGoalState | null; onState: (state: FitGoalState) => void }) {
  const isFavorite = Boolean(state?.favoriteFoodIds?.includes(food.id));
  return (
    <div className="min-w-48 shrink-0 rounded-[26px] bg-fit-muted p-3 dark:bg-white/5">
      <button onClick={() => onPick(food)} className="w-full text-left">
        <span className="block font-black text-fit-text dark:text-white">{food.name}</span>
        <span className="text-xs font-bold text-fit-mutedText">{food.calories} cal - {food.protein}g protein</span>
      </button>
      <div className="mt-2 flex gap-2">
        <button onClick={() => onLog(food)} disabled={!state || logged} className="flex-1 disabled:opacity-90">
          <FoodLogButton logged={logged} disabled={!state || logged} />
        </button>
        {state && <button onClick={() => onState(toggleFavoriteFood(state, food.id))} className={`grid h-11 w-11 place-items-center rounded-[18px] ${isFavorite ? "bg-fit-warning text-fit-ink" : "bg-fit-surface text-fit-mutedText dark:bg-white/10"}`} aria-label="Favourite food"><Star size={15} /></button>}
      </div>
    </div>
  );
}

function FoodDropdownRow({ food, logged, disabled, onPick, onLog }: { food: FoodItem; logged: boolean; disabled: boolean; onPick: () => void; onLog: (quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1);
  const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;

  return (
    <div className="grid gap-2 rounded-[22px] p-2 hover:bg-fit-muted dark:hover:bg-white/5 min-[430px]:grid-cols-[1fr_12rem_82px] min-[430px]:items-center">
      <button type="button" onClick={onPick} className="min-w-0 text-left">
        <span className="block truncate text-sm font-black text-fit-text dark:text-white">{food.name}</span>
        <span className="block truncate text-xs font-semibold text-fit-mutedText">
          {food.subcategory} - {food.calories} cal per {food.servingSize}{food.servingUnit}
        </span>
      </button>
      <NumberStepper label="Qty" value={quantity} onChange={setQuantity} min={0.25} max={20} step={0.25} />
      <button type="button" onClick={() => onLog(safeQuantity)} disabled={disabled} className="disabled:opacity-90">
        <FoodLogButton logged={logged} disabled={disabled} />
      </button>
    </div>
  );
}

function FoodSearchRow({ food, selected, favorite, logged, onPick, onLog, state, onState }: { food: FoodItem; selected: boolean; favorite: boolean; logged: boolean; onPick: (food: FoodItem) => void; onLog: (food: FoodItem, override?: { multiplier?: number }) => void; state: FitGoalState | null; onState: (state: FitGoalState) => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className={`rounded-[26px] p-3 ${selected ? "bg-fit-text text-white dark:bg-white dark:text-fit-bg" : "bg-fit-muted text-fit-text dark:bg-white/5 dark:text-white"}`}>
      <button onClick={() => onPick(food)} className="w-full text-left">
        <span className="block font-black">{food.name}</span>
        <span className={`text-xs font-bold ${selected ? "text-white/70 dark:text-fit-bg/70" : "text-fit-mutedText"}`}>{food.subcategory} - {food.calories} cal - {food.servingSize}{food.servingUnit}</span>
        <span className={`mt-1 block text-xs font-bold ${selected ? "text-white/70 dark:text-fit-bg/70" : "text-fit-mutedText"}`}>{food.verifiedStatus} - {food.source} - {food.tags.slice(0, 4).join(", ")}</span>
      </button>
      <div className="mt-2 grid gap-2 min-[430px]:grid-cols-[12rem_1fr_40px]">
        <div className={selected ? "[&_*]:border-white/20 [&_*]:text-white dark:[&_*]:text-fit-bg" : ""}>
          <NumberStepper label="Qty" value={quantity} onChange={setQuantity} min={0.25} max={20} step={0.25} />
        </div>
        <button onClick={() => onLog(food, { multiplier: Number.isFinite(quantity) && quantity > 0 ? quantity : 1 })} disabled={!state || logged} className="disabled:opacity-90">
          <FoodLogButton logged={logged} disabled={!state || logged}>Log</FoodLogButton>
        </button>
        {state && <button onClick={() => onState(toggleFavoriteFood(state, food.id))} className={`grid h-11 place-items-center rounded-[18px] ${favorite ? "bg-fit-warning text-fit-ink" : "bg-white text-fit-mutedText dark:bg-white/10"}`} aria-label="Favourite food"><Star size={16} /></button>}
      </div>
    </div>
  );
}

function CustomFoodForm({ open, setOpen, onSubmit }: { open: boolean; setOpen: (open: boolean) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left">
        <span>
          <span className="block text-sm font-bold text-fit-primary">Custom food</span>
          <span className="text-xl font-black text-fit-text dark:text-white">Add missing food</span>
        </span>
        <Plus size={20} />
      </button>
      {open && (
        <form onSubmit={onSubmit} className="mt-4 grid gap-3">
          <Input name="name" label="Food name" required />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select name="category" label="Category" options={customFoodCategories} />
            <Input name="subcategory" label="Subcategory" placeholder="brand, cooked style" />
            <NumberStepper name="servingSize" label="Serving size" defaultValue={1} min={0.1} max={1000} step={0.1} />
            <Input name="servingUnit" label="Unit" placeholder="cup, g, ml, slice" required />
            <NumberStepper name="servings" label="Servings to log" defaultValue={1} min={0.25} max={20} step={0.25} presets={[0.5, 1, 2]} />
            <Select name="mealType" label="Meal type" options={mealTypes} />
            <Input name="calories" label="Calories" type="number" min="0" required />
            <Input name="protein" label="Protein g" type="number" min="0" required />
            <Input name="carbs" label="Carbs g" type="number" min="0" required />
            <Input name="fats" label="Fats g" type="number" min="0" required />
            <Input name="sugar" label="Sugar g" type="number" min="0" defaultValue="0" />
            <Input name="fibre" label="Fibre g" type="number" min="0" defaultValue="0" />
            <Input name="sodium" label="Sodium mg" type="number" min="0" defaultValue="0" />
            <Input name="caffeineMg" label="Caffeine mg" type="number" min="0" />
          </div>
          <Input name="vitamins" label="Vitamins" placeholder="Vitamin C, Vitamin D" />
          <Input name="minerals" label="Minerals" placeholder="Iron, Calcium, Potassium" />
          <Input name="tags" label="Tags/synonyms" placeholder="brand, takeaway, drink" />
          <Input name="preparationMethod" label="Preparation" placeholder="boiled, fried, oat milk, restaurant estimate" />
          <label className="flex items-center gap-2 text-sm font-black text-fit-text dark:text-white"><input name="isDrink" type="checkbox" /> Drink</label>
          <select name="status" className="h-12 rounded-[20px] border border-fit-border bg-fit-muted px-3 text-sm font-bold outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5">
            <option value="eaten">Eaten</option>
            <option value="planned">Planned</option>
          </select>
          <button className="h-12 rounded-[20px] bg-fit-text text-sm font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg">Save to my foods and log</button>
        </form>
      )}
    </article>
  );
}

function LogSummary({ title, logs, totals, state, onChange, planned = false }: { title: string; logs: FoodLogEntry[]; totals: ReturnType<typeof foodLogTotals>; state: FitGoalState | null; onChange: (state: FitGoalState) => void; planned?: boolean }) {
  return (
    <article className="rounded-[32px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
      <h2 className="text-xl font-black text-fit-text dark:text-white">{title}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs font-black min-[360px]:grid-cols-4">
        <Macro label="Cal" value={totals.calories} />
        <Macro label="Pro" value={`${totals.protein}g`} />
        <Macro label="Sugar" value={`${totals.sugar}g`} />
        <Macro label="Caff" value={`${totals.caffeineMg}mg`} />
      </div>
      <div className="mt-3 space-y-2">
        {logs.length === 0 ? (
          <p className="rounded-[22px] bg-fit-muted p-3 text-sm font-semibold text-fit-mutedText dark:bg-white/5">No {planned ? "planned" : "eaten"} foods yet.</p>
        ) : logs.map((log) => (
          <div key={log.id} className="rounded-[22px] bg-fit-muted p-3 dark:bg-white/5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-black text-fit-text dark:text-white">{log.foodName}</p>
                <p className="text-xs font-semibold text-fit-mutedText">{log.mealType} - {log.servingMultiplier}x {log.serving}</p>
                <p className="text-sm font-semibold text-fit-mutedText">{log.calories} cal - {log.protein}g protein - {log.source}</p>
              </div>
              <div className="flex gap-2">
                {planned && state && <button onClick={() => onChange(convertPlannedFood(state, log.id))} className="grid h-10 w-10 place-items-center rounded-[16px] bg-fit-success text-fit-ink" aria-label="Mark eaten"><Check size={16} /></button>}
                {state && <button onClick={() => onChange(deleteFoodLog(state, log.id))} className="grid h-10 w-10 place-items-center rounded-[16px] bg-fit-surfaceElevated text-fit-mutedText dark:bg-fit-darkElevated" aria-label="Delete food"><Trash2 size={16} /></button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...inputProps } = props;
  return (
    <label>
      <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">{label}</span>
      <input className="h-12 w-full rounded-[20px] border border-fit-border bg-fit-muted px-3 text-sm font-bold outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5" {...inputProps} />
    </label>
  );
}

function Select({ name, label, options }: { name: string; label: string; options: string[] }) {
  return (
    <label>
      <span className="mb-2 block text-sm font-black text-fit-text dark:text-white">{label}</span>
      <select name={name} className="h-12 w-full rounded-[20px] border border-fit-border bg-fit-muted px-3 text-sm font-bold outline-none focus:border-fit-primary dark:border-white/10 dark:bg-white/5">
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function Macro({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[18px] bg-fit-muted p-2 dark:bg-white/5">
      <p className="text-xs text-fit-mutedText">{label}</p>
      <p className="text-fit-text dark:text-white">{value}</p>
    </div>
  );
}

function splitList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function combineFoods(name: string, foods: FoodItem[], tags: string[]): FoodItem {
  const vitamins = Array.from(new Set(foods.flatMap((food) => food.vitamins)));
  const minerals = Array.from(new Set(foods.flatMap((food) => food.minerals)));
  return {
    id: `combo-${foods.map((food) => food.id).join("-")}`,
    name,
    category: "restaurant-meals",
    subcategory: "combination",
    servingSize: 1,
    servingUnit: "combo",
    calories: foods.reduce((sum, food) => sum + food.calories, 0),
    protein: foods.reduce((sum, food) => sum + food.protein, 0),
    carbs: foods.reduce((sum, food) => sum + food.carbs, 0),
    fats: foods.reduce((sum, food) => sum + food.fats, 0),
    sugar: foods.reduce((sum, food) => sum + food.sugar, 0),
    fibre: foods.reduce((sum, food) => sum + food.fibre, 0),
    sodium: foods.reduce((sum, food) => sum + food.sodium, 0),
    caffeineMg: foods.reduce((sum, food) => sum + (food.caffeineMg ?? 0), 0),
    vitamins,
    minerals,
    tags,
    synonyms: [],
    commonServingOptions: [{ label: "1 combo", multiplier: 1 }, { label: "1/2 combo", multiplier: 0.5 }],
    preparationMethod: "built from ingredients",
    isDrink: foods.every((food) => food.isDrink),
    isCustom: false,
    source: "custom",
    verifiedStatus: "estimated",
    fitnessBenefit: "Built from selected ingredients so the estimate is more personal.",
    mealUse: "Use when a ready-made food is missing."
  };
}
