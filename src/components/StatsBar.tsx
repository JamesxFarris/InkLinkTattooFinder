type Stat = {
  label: string;
  value: string | number;
};

export function StatsBar({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid max-w-2xl grid-cols-3 gap-2 sm:gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl bg-white px-2 py-3 text-center sm:p-4 shadow-[var(--card-shadow)] ring-1 ring-stone-900/[0.04] dark:bg-stone-900 dark:ring-stone-700"
        >
          <p className="text-lg font-bold sm:text-2xl text-teal-700">{stat.value}</p>
          <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
            {stat.label}
          </p>
        </div>
      ))}
    </div>
  );
}
