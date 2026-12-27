"use client";

import Link from "@/components/Link";
import { cn, STYLE_PAGE_MIN_LISTINGS } from "@/lib/utils";

type Category = {
  id: number;
  name: string;
  slug: string;
  _count: { listings: number };
};

type StyleFilterProps = {
  categories: Category[];
  basePath: string;
  activeStyle?: string;
};

export function StyleFilter({ categories, basePath, activeStyle }: StyleFilterProps) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0">
      <Link
        href={basePath}
        className={cn(
          "shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
          !activeStyle
            ? "bg-teal-700 text-white"
            : "bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
        )}
      >
        All
      </Link>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`${basePath}/style/${cat.slug}`}
          // Handy for visitors, but too thin for Google to spend a visit on
          rel={cat._count.listings < STYLE_PAGE_MIN_LISTINGS ? "nofollow" : undefined}
          className={cn(
            "shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
            activeStyle === cat.slug
              ? "bg-teal-700 text-white"
              : "bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          )}
        >
          {cat.name}
        </Link>
      ))}
    </div>
  );
}
