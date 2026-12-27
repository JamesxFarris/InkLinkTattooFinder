import { CategoryIcon } from "./CategoryIcon";

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <CategoryIcon slug="traditional" className="h-10 w-10 rounded-full ring-1 ring-stone-900/10" />
      <span className={`font-display text-xl font-bold tracking-tight ${onDark ? "text-white" : "text-stone-900"}`}>
        Ink<span className={onDark ? "text-teal-400" : "text-teal-700"}>Link</span>
      </span>
    </span>
  );
}
