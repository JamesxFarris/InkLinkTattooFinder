import Link from "@/components/Link";
import type { BreadcrumbItem } from "@/types";

export function Breadcrumbs({ items, onDark = false }: { items: BreadcrumbItem[]; onDark?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className={`flex flex-wrap items-center gap-1.5 text-sm ${onDark ? "text-stone-300" : "text-stone-600"}`}>
        <li>
          <Link
            href="/"
            className={onDark ? "hover:text-white" : "hover:text-teal-700"}
          >
            Home
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className={onDark ? "text-stone-500" : "text-stone-300"}>/</span>
            {item.href ? (
              <Link
                href={item.href}
                className={onDark ? "hover:text-white" : "hover:text-teal-700"}
              >
                {item.label}
              </Link>
            ) : (
              <span className={`font-medium ${onDark ? "text-white" : "text-stone-900"}`}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
