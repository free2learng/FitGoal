"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Cloud, LogOut, UserRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HeroCard } from "@/components/PremiumUI";
import { linkSignedInUser, loadAccount, loadState, performanceSummary, saveAccount, saveState } from "@/lib/storage";
import { supabase } from "@/lib/supabase/client";
import { FitGoalAccount, FitGoalState } from "@/lib/types";

export default function AccountPage() {
  const [account, setAccount] = useState<FitGoalAccount | null>(null);
  const [state, setState] = useState<FitGoalState | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function init() {
      const saved = loadState();
      setState(saved);
      setAccount(saved?.account ?? loadAccount());

      const linked = await linkSignedInUser();
      if (linked) {
        setAccount(linked.account);
        setState(linked.state);
        setMessage(linked.restored
          ? "Google account connected. Your saved FitGoal data is now on this device."
          : "Google account connected. Your FitGoal data is saved to your account.");
      }
    }
    void init();
  }, []);

  async function continueWithGoogle() {
    if (!supabase) {
      setMessage("Supabase is not configured yet. Add Supabase environment variables to enable Google sign-in.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/account` }
    });
  }

  function continueAsGuest() {
    const guestAccount = saveAccount({
      mode: "guest",
      guestId: account?.guestId ?? crypto.randomUUID(),
      startedAt: account?.startedAt ?? new Date().toISOString()
    });
    setAccount(guestAccount);
    const saved = loadState();
    if (saved) {
      const next = { ...saved, account: guestAccount };
      saveState(next);
      setState(next);
    }
    setMessage("Guest mode enabled. Your data stays on this device until you connect Google.");
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    continueAsGuest();
  }

  const summary = state ? performanceSummary(state) : null;
  const connected = account?.mode === "google";

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-5">
        <HeroCard
          eyebrow="Account"
          title="Save your FitGoal progress."
          body="Use Google to sync performance data across all your devices, or continue as a guest on this device."
          icon={connected ? <Cloud size={24} /> : <UserRound size={24} />}
        />

        {message && (
          <p role="status" className="rounded-[24px] bg-fit-success/20 p-4 text-sm font-black text-fit-text dark:text-white">
            {message}
          </p>
        )}

        <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-fit-success/20 text-fit-text dark:text-white">
              {connected ? <Cloud size={20} /> : <UserRound size={20} />}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-fit-mutedText">Current mode</p>
              <h2 className="mt-1 text-2xl font-black text-fit-text dark:text-white">{connected ? "Google account" : "Guest"}</h2>
              <p className="mt-1 text-sm font-semibold text-fit-mutedText">{connected ? account?.email : "Stored locally on this browser"}</p>
            </div>
          </div>
        </article>

        <div className="grid gap-3 sm:grid-cols-2">
          {connected ? (
            <button onClick={signOut} className="flex min-h-14 items-center justify-center gap-2 rounded-[22px] border border-fit-border bg-fit-surfaceElevated px-4 text-sm font-black text-fit-text transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white sm:col-span-2">
              <LogOut size={17} /> Sign out
            </button>
          ) : (
            <>
              <button onClick={continueWithGoogle} className="flex min-h-14 items-center justify-center gap-2 rounded-[22px] bg-fit-text px-4 text-sm font-black text-white transition-transform active:scale-95 dark:bg-white dark:text-fit-bg">
                Continue with Google <ArrowRight size={18} />
              </button>
              <button onClick={continueAsGuest} className="flex min-h-14 items-center justify-center gap-2 rounded-[22px] border border-fit-border bg-fit-surfaceElevated px-4 text-sm font-black text-fit-text transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white">
                Use as guest
              </button>
            </>
          )}
        </div>

        <article className="rounded-[30px] border border-fit-border bg-fit-surfaceElevated p-5 shadow-premium dark:border-white/10 dark:bg-fit-darkElevated">
          <p className="flex items-center gap-2 text-sm font-black text-fit-primary"><CheckCircle2 size={17} /> Performance data saved</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Food logs" value={summary?.totalFoodLogs ?? 0} />
            <Stat label="Hydration logs" value={summary?.totalHydrationLogs ?? 0} />
            <Stat label="Workouts done" value={summary?.workoutsCompleted ?? 0} />
            <Stat label="Avg protein" value={`${summary?.averageProteinLogged ?? 0}g`} />
          </div>
          <p className="mt-4 text-sm font-semibold leading-6 text-fit-mutedText">Google users sync a secure snapshot across devices. Guest users can still use FitGoal, with data kept in this browser.</p>
        </article>

        <div className="grid gap-3 sm:grid-cols-2">
          {state && (
            <Link href="/onboarding" className="flex h-12 items-center justify-center rounded-[20px] border border-fit-border bg-fit-surfaceElevated text-sm font-black text-fit-text transition-transform active:scale-95 dark:border-white/10 dark:bg-fit-darkElevated dark:text-white">
              Edit my details
            </Link>
          )}
          <Link href={state ? "/dashboard" : "/onboarding"} className={`flex h-12 items-center justify-center rounded-[20px] bg-fit-success text-sm font-black text-fit-ink transition-transform active:scale-95 ${state ? "" : "sm:col-span-2"}`}>
            {state ? "Back to dashboard" : "Start setup"}
          </Link>
        </div>
      </section>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[20px] bg-fit-muted p-3 dark:bg-white/5">
      <p className="text-[11px] font-black uppercase tracking-normal text-fit-mutedText">{label}</p>
      <p className="mt-1 text-xl font-black text-fit-text dark:text-white">{value}</p>
    </div>
  );
}
