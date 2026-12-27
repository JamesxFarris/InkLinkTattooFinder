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
      className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md"
    >
      <CategoryIcon slug={category.slug} />
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-stone-900 transition-colors group-hover:text-teal-700">
          {category.name}
        </h3>
        <p className="mt-0.5 text-sm text-stone-500">
          {count.toLocaleString("en-US")} {count === 1 ? "shop" : "shops"}
        </p>
      </div>
      <svg
        className="mr-2 h-5 w-5 shrink-0 text-stone-400 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-teal-600"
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
