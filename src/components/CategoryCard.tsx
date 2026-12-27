import Link from "@/components/Link";
import { CategoryIcon } from "./CategoryIcon";
import type { CategoryWithCount } from "@/types";

export function CategoryCard({
  category,
  href,
}: {
  category: CategoryWithCount;
  href: string;
}) {
  const count = category._count.listings;

  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-sm sm:flex-row sm:gap-4 sm:text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md"
    >
      <CategoryIcon slug={category.slug} className="h-28 w-28 sm:h-24 sm:w-24" />
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-stone-900 transition-colors group-hover:text-teal-700">
          {category.name}
        </h3>
        <p className="mt-0.5 text-sm text-stone-500">
          {count.toLocaleString("en-US")} {count === 1 ? "shop" : "shops"}
        </p>
      </div>
      <svg
        className="mr-2 hidden h-5 w-5 shrink-0 sm:block text-stone-400 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-teal-700"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}
