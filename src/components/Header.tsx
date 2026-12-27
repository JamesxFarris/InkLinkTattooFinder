import Link from "@/components/Link";
import { HeaderAuth } from "@/components/auth/HeaderAuth";
import { MobileNav } from "@/components/MobileNav";

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22" fill="currentColor" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/60 bg-stone-50 lg:bg-white/95 lg:backdrop-blur-lg dark:border-stone-800/40 dark:bg-stone-950 dark:lg:bg-stone-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="InkLink Tattoo Finder — Home">
          <LogoMark className="h-8 w-8 text-teal-500 dark:text-teal-500" />
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              Ink<span className="text-teal-500 dark:text-teal-500">Link</span>
            </span>
            <span className="hidden text-xs font-medium uppercase tracking-widest text-stone-400 sm:inline lg:hidden xl:inline dark:text-stone-500">
              Tattoo Finder
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-4 lg:flex xl:gap-6" aria-label="Main navigation">
          {[
            { href: "/tattoo-shops", label: "Browse States" },
            { href: "/categories", label: "Styles" },
            { href: "/search", label: "Search" },
            { href: "/blog", label: "Blog" },
            { href: "/about", label: "About" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-sm font-medium text-stone-500 transition-colors hover:text-teal-500 dark:text-stone-400 dark:hover:text-teal-400"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <HeaderAuth />
          <Link
            href="/for-shop-owners"
            className="hidden whitespace-nowrap rounded-full border border-teal-500 px-4 py-1.5 text-sm font-semibold text-teal-600 transition-all hover:bg-teal-50 hover:shadow-lg hover:shadow-teal-500/10 lg:inline-flex dark:text-teal-400 dark:hover:bg-teal-500/10"
          >
            Claim Your Shop
          </Link>
          <Link
            href="/list-your-shop"
            className="hidden whitespace-nowrap rounded-full bg-teal-500 px-4 py-1.5 text-sm font-semibold text-white transition-all hover:bg-teal-600 hover:shadow-lg hover:shadow-teal-500/20 lg:inline-flex"
          >
            List Your Shop
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
