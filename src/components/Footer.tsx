import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-stone-800 bg-stone-950" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:pr-8">
            <Link prefetch={false} href="/" className="inline-flex items-baseline gap-1.5" aria-label="InkLink Tattoo Finder">
              <span className="text-xl font-bold text-teal-500">InkLink</span>
              <span className="text-xs font-medium text-stone-500">
                Tattoo Finder
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              Find the best tattoo artists and shops near you. Browse by style,
              city, and read reviews to find your perfect artist.
            </p>
          </div>

          {/* Popular Styles */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Popular Styles
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { name: "Traditional", slug: "traditional" },
                { name: "Realism", slug: "realism" },
                { name: "Japanese", slug: "japanese" },
                { name: "Fine Line", slug: "fine-line" },
                { name: "Blackwork", slug: "blackwork" },
              ].map((style) => (
                <li key={style.slug}>
                  <Link
                    prefetch={false}
                    href={`/categories/${style.slug}`}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-400"
                  >
                    {style.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  prefetch={false}
                  href="/styles"
                  className="text-sm font-medium text-teal-500 transition-colors hover:text-teal-400"
                >
                  All Styles Guide
                </Link>
              </li>
            </ul>
          </div>

          {/* Top Cities */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Top Cities
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { name: "New York", path: "/tattoo-shops/new-york/new-york" },
                { name: "Los Angeles", path: "/tattoo-shops/california/los-angeles" },
                { name: "Chicago", path: "/tattoo-shops/illinois/chicago" },
                { name: "Houston", path: "/tattoo-shops/texas/houston" },
                { name: "Phoenix", path: "/tattoo-shops/arizona/phoenix" },
                { name: "Philadelphia", path: "/tattoo-shops/pennsylvania/philadelphia" },
                { name: "San Antonio", path: "/tattoo-shops/texas/san-antonio" },
                { name: "San Diego", path: "/tattoo-shops/california/san-diego" },
                { name: "Dallas", path: "/tattoo-shops/texas/dallas" },
                { name: "Miami", path: "/tattoo-shops/florida/miami" },
              ].map((city) => (
                <li key={city.path}>
                  <Link
                    prefetch={false}
                    href={city.path}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-400"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  prefetch={false}
                  href="/tattoo-shops"
                  className="text-sm font-medium text-teal-500 transition-colors hover:text-teal-400"
                >
                  Browse All States
                </Link>
              </li>
            </ul>
          </div>

          {/* Browse by State */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Browse by State
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { name: "California", slug: "california" },
                { name: "Texas", slug: "texas" },
                { name: "Florida", slug: "florida" },
                { name: "New York", slug: "new-york" },
                { name: "Illinois", slug: "illinois" },
                { name: "Pennsylvania", slug: "pennsylvania" },
                { name: "Arizona", slug: "arizona" },
                { name: "Georgia", slug: "georgia" },
              ].map((state) => (
                <li key={state.slug}>
                  <Link
                    prefetch={false}
                    href={`/tattoo-shops/${state.slug}`}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-400"
                  >
                    {state.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  prefetch={false}
                  href="/tattoo-shops"
                  className="text-sm font-medium text-teal-500 transition-colors hover:text-teal-400"
                >
                  All States
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Company
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { name: "About", href: "/about" },
                { name: "Contact", href: "/contact" },
                { name: "List Your Shop", href: "/list-your-shop" },
                { name: "Privacy Policy", href: "/privacy" },
                { name: "Terms of Service", href: "/terms" },
                { name: "DMCA / Takedown", href: "/dmca" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    prefetch={false}
                    href={link.href}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-400"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-stone-800 pt-8">
          <p className="text-center text-sm text-stone-500">
            &copy; {new Date().getFullYear()} InkLink Tattoo Finder. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
