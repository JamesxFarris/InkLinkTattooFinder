import Link from "@/components/Link";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="border-t border-stone-800 bg-stone-950" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:pr-8">
            <Link href="/" className="inline-flex" aria-label="InkLink Tattoo Finder">
              <Logo onDark />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              Find the best tattoo artists and shops near you. Browse by style,
              city, and compare Google ratings to find your perfect artist.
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
                    href={`/categories/${style.slug}`}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-300"
                  >
                    {style.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/styles"
                  className="text-sm font-medium text-teal-400 transition-colors hover:text-teal-300"
                >
                  All Styles Guide
                </Link>
              </li>
            </ul>
          </div>

          {/* Top Cities: only ones with 10+ shops, since smaller cities have no page */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Top Cities
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { name: "Seattle", path: "/tattoo-shops/washington/seattle" },
                { name: "Chicago", path: "/tattoo-shops/illinois/chicago" },
                { name: "New York", path: "/tattoo-shops/new-york/new-york" },
                { name: "Salt Lake City", path: "/tattoo-shops/utah/salt-lake-city" },
                { name: "Austin", path: "/tattoo-shops/texas/austin" },
                { name: "San Francisco", path: "/tattoo-shops/california/san-francisco" },
                { name: "Jacksonville", path: "/tattoo-shops/florida/jacksonville" },
                { name: "Brooklyn", path: "/tattoo-shops/new-york/brooklyn" },
                { name: "Cincinnati", path: "/tattoo-shops/ohio/cincinnati" },
                { name: "Minneapolis", path: "/tattoo-shops/minnesota/minneapolis" },
              ].map((city) => (
                <li key={city.path}>
                  <Link
                    href={city.path}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-300"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tattoo-shops"
                  className="text-sm font-medium text-teal-400 transition-colors hover:text-teal-300"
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
                    href={`/tattoo-shops/${state.slug}`}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-300"
                  >
                    {state.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tattoo-shops"
                  className="text-sm font-medium text-teal-400 transition-colors hover:text-teal-300"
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
                    href={link.href}
                    className="text-sm text-stone-400 transition-colors hover:text-teal-300"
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
