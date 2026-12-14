export function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[24px] border border-fit-border bg-fit-surfaceElevated p-4 shadow-sm dark:border-white/10 dark:bg-fit-darkElevated">
      <p className="text-xs font-black uppercase tracking-normal text-fit-mutedText">{label}</p>
      <p className="mt-1 text-2xl font-black text-fit-text dark:text-white">{value}</p>
      <p className="mt-1 text-sm font-semibold text-fit-mutedText">{hint}</p>
    </div>
  );
}
