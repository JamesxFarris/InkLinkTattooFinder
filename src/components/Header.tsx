import Link from "@/components/Link";
import { HeaderAuth } from "@/components/auth/HeaderAuth";
import { Logo } from "@/components/Logo";
import { MobileNav } from "@/components/MobileNav";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/60 bg-stone-50 lg:bg-white/95 lg:backdrop-blur-lg dark:border-stone-800/40 dark:bg-stone-950 dark:lg:bg-stone-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="InkLink Tattoo Finder — Home">
          <Logo />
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
              className="whitespace-nowrap text-sm font-medium text-stone-500 transition-colors hover:text-teal-700 dark:text-stone-400 dark:hover:text-teal-400"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <HeaderAuth />
          <Link
            href="/for-shop-owners"
            className="hidden whitespace-nowrap rounded-full border border-teal-700 px-4 py-1.5 text-sm font-semibold text-teal-700 transition-all hover:bg-teal-50 hover:shadow-lg lg:inline-flex dark:text-teal-400 dark:hover:bg-teal-500/10"
          >
            Claim Your Shop
          </Link>
          <Link
            href="/list-your-shop"
            className="hidden whitespace-nowrap rounded-full bg-teal-700 px-4 py-1.5 text-sm font-semibold text-white transition-all hover:bg-teal-800 hover:shadow-lg lg:inline-flex"
          >
            List Your Shop
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
