export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "@/components/Link";
import { SearchBar } from "@/components/SearchBar";
import { CategoryCard } from "@/components/CategoryCard";
import { CityImageCard } from "@/components/CityImageCard";
import { JsonLd, websiteJsonLd, organizationJsonLd, faqJsonLd } from "@/components/JsonLd";
import { getAllCategories, getTopCities, getAllStates, getPopularSearchCombos, getTotalListingCount, formatApproxCount } from "@/lib/queries";
import type { FaqItem } from "@/lib/faq";
import type { Metadata } from "next";
import { homePageMeta, fullMeta } from "@/lib/seo";

export const metadata: Metadata = fullMeta({ ...homePageMeta(), url: "/" });

const homepageFaq: FaqItem[] = [
  {
    question: "How do I find a good tattoo artist near me?",
    answer: "Use InkLink Tattoo Finder to search by your zip code or city. You can filter by tattoo style, check Google ratings, and view artist portfolios. Look for artists with consistent quality in the style you want, positive reviews, and proper licensing.",
  },
  {
    question: "How much does a tattoo cost?",
    answer: "Tattoo pricing varies widely depending on size, detail, color, placement, and the artist's experience. Small simple designs may start around $50\u2013$100, while larger or more detailed pieces can range from $200 to several thousand dollars. Most artists charge by the hour ($100\u2013$300/hr) or offer flat rates for specific designs. Always discuss pricing during a consultation before committing.",
  },
  {
    question: "What should I look for when choosing a tattoo shop?",
    answer: "Look for a clean, licensed shop that follows health department regulations. Check that artists use single-use needles, sterile equipment, and proper sanitation practices. Read online reviews, view portfolios of their work, and visit the shop in person if possible. A reputable shop will be happy to answer questions about their sterilization process.",
  },
  {
    question: "Does getting a tattoo hurt?",
    answer: "Pain levels vary by placement, size, and personal tolerance. Areas with more bone or nerve endings (ribs, spine, inner arm, feet) tend to be more painful, while fleshier areas (outer arm, thigh, calf) are generally more tolerable. Most people describe the sensation as a scratching or burning feeling. Your artist can advise on what to expect for your specific placement.",
  },
  {
    question: "How do I take care of a new tattoo?",
    answer: "Follow your artist's aftercare instructions carefully. Generally, keep the tattoo clean and moisturized, avoid soaking it in water (no pools or baths) for 2\u20134 weeks, stay out of direct sunlight, and don't pick or scratch at peeling skin. Use a fragrance-free moisturizer and wash gently with mild soap. Proper aftercare is essential for vibrant, long-lasting results.",
  },
  {
    question: "What tattoo styles are most popular?",
    answer: "The most popular tattoo styles include Traditional (bold lines, classic imagery), Realism (photorealistic portraits and nature), Japanese (large-scale with dragons, koi, waves), Fine Line (delicate minimal designs), Blackwork (bold black ink patterns), and Watercolor (painterly color blends). Browse our style categories to find artists who specialize in each.",
  },
  {
    question: "Do I need an appointment or can I walk in?",
    answer: "It depends on the shop. Many tattoo shops accept walk-ins for smaller, simpler pieces, while custom or larger work typically requires an appointment booked in advance. Popular artists may have wait times of weeks or months. Check individual shop listings on InkLink to see their walk-in policy, or contact them directly to book a consultation.",
  },
  {
    question: "How old do you have to be to get a tattoo?",
    answer: "In most US states, you must be 18 years old to get a tattoo. Some states allow minors (typically 16+) to get tattooed with written parental consent and a parent present. Regulations vary by state, so check your local laws. Reputable shops will always verify age with a valid photo ID before tattooing.",
  },
];

export default async function HomePage() {
  const [categories, cities, states, popularSearches, totalCount] = await Promise.all([
    getAllCategories(),
    getTopCities(12),
    getAllStates(),
    getPopularSearchCombos(12),
    getTotalListingCount(),
  ]);

  // Phones show the 12 states with the most shops; larger screens show them all
  const topStates = new Set(
    [...states].sort((a, b) => b._count.listings - a._count.listings).slice(0, 12).map((s) => s.id)
  );
  const shopCount = formatApproxCount(totalCount);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={faqJsonLd(homepageFaq)} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0d0f13]">
        {/* Flash art down both sides on wide screens, along the bottom on small ones */}
        <Image src="/style-art/hero-left.webp" alt="" width={370} height={1024} unoptimized className="absolute inset-y-0 left-0 hidden h-full w-[15vw] object-cover object-left lg:block" />
        <Image src="/style-art/hero-right.webp" alt="" width={376} height={1024} unoptimized className="absolute inset-y-0 right-0 hidden h-full w-[15vw] object-cover object-right lg:block" />

        <div className="relative mx-auto max-w-3xl px-4 pb-10 pt-12 text-center sm:pt-20 lg:pb-24">
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Find Your Tattoo Artist
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-stone-300">
            Browse {shopCount} tattoo shops and artists by style, city, and ratings.
          </p>
          <div className="mt-8 flex justify-center">
            <SearchBar size="large" />
          </div>

          {/* Trust indicators */}
          <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-stone-300">
            <span className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Free to use
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              Google ratings
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-teal-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              {shopCount} shops nationwide
            </span>
          </div>

          {/* Quick browse links */}
          <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-stone-300">Popular:</span>
            {[
              { label: "Traditional", href: "/categories/traditional" },
              { label: "Realism", href: "/categories/realism" },
              { label: "Japanese", href: "/categories/japanese" },
              { label: "Fine Line", href: "/categories/fine-line" },
              { label: "Blackwork", href: "/categories/blackwork" },
            ].map((style) => (
              <Link
                key={style.href}
                href={style.href}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white"
              >
                {style.label}
              </Link>
            ))}
          </div>
        </div>
        <Image src="/style-art/hero-strip.webp" alt="" width={1024} height={370} unoptimized className="mx-auto w-full max-w-xl lg:hidden" />
      </section>

      {/* Popular Styles */}
      <section className="border-y border-stone-200/60 bg-stone-100/40 dark:border-stone-800/40 dark:bg-stone-900/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-20 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
              Browse by Style
            </h2>
            <p className="mt-4 text-stone-500 dark:text-stone-400">
              Find artists who specialize in your preferred tattoo style.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {categories.slice(0, 12).map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                href={`/categories/${category.slug}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Top Cities */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
            Top Cities
          </h2>
          <p className="mt-4 text-stone-500 dark:text-stone-400">
            Explore the best tattoo scenes in major cities across the US.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {cities.map((city, i) => (
            <CityImageCard key={city.id} city={city} index={i} />
          ))}
        </div>
      </section>

      {/* Browse by State */}
      <section className="border-t border-stone-200/60 bg-stone-100/40 dark:border-stone-800/40 dark:bg-stone-900/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-20 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
              Browse by State
            </h2>
            <p className="mt-4 text-stone-500 dark:text-stone-400">
              Find tattoo shops and artists in every state across the US.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {states.map((state) => (
              <Link
                key={state.id}
                href={`/tattoo-shops/${state.slug}`}
                className={`group h-20 w-[calc(50%-0.375rem)] flex-col items-center justify-center rounded-xl border border-stone-200/60 bg-white text-center transition-all hover:-translate-y-0.5 hover:border-teal-500/50 hover:shadow-lg sm:w-[calc(33.333%-0.5rem)] md:w-[calc(25%-0.5625rem)] lg:w-[calc(20%-0.6rem)] xl:w-[calc(16.666%-0.625rem)] dark:border-stone-700/50 dark:bg-stone-800/60 dark:hover:border-teal-500/40 ${topStates.has(state.id) ? "flex" : "hidden sm:flex"}`}
              >
                <span className="text-xs font-bold tracking-widest text-teal-700 dark:text-teal-400">
                  {state.abbreviation}
                </span>
                <span className="mt-1 block text-sm font-semibold text-stone-800 transition-colors group-hover:text-teal-700 dark:text-stone-200 dark:group-hover:text-teal-400">
                  {state.name}
                </span>
                <span className="mt-0.5 text-xs text-stone-500 dark:text-stone-500">
                  {state._count.listings} {state._count.listings === 1 ? "shop" : "shops"}
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center sm:hidden">
            <Link href="/tattoo-shops" className="font-semibold text-teal-700 underline">
              See all states
            </Link>
          </div>
        </div>
      </section>

      {/* Popular Searches */}
      {popularSearches.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
              Popular Searches
            </h2>
            <p className="mt-4 text-stone-500 dark:text-stone-400">
              Explore popular tattoo styles in cities across the US.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {popularSearches.map((combo) => (
              <Link
                key={combo.href}
                href={combo.href}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-all hover:-translate-y-0.5 hover:border-teal-500 hover:text-teal-700 hover:shadow-md dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:border-teal-500 dark:hover:text-teal-400"
              >
                {combo.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:py-20 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-stone-500 dark:text-stone-400">
            Everything you need to know about finding and getting tattoos.
          </p>
        </div>
        <div className="space-y-6">
          {homepageFaq.map((faq) => (
            <div key={faq.question}>
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                {faq.question}
              </h3>
              <p className="mt-2 leading-relaxed text-stone-600 dark:text-stone-400">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-20 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-white">
            Own a tattoo shop?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-stone-400">
            Join {shopCount} shops already listed on InkLink. Claim your listing,
            update your info, and reach people looking for their
            next tattoo artist.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/for-shop-owners"
              className="inline-flex rounded-full bg-teal-700 px-8 py-3.5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-teal-800 hover:shadow-xl"
            >
              Claim Your Shop
            </Link>
            <Link
              href="/list-your-shop"
              className="inline-flex rounded-full border border-stone-600 px-8 py-3.5 text-sm font-semibold text-stone-300 transition-all hover:border-stone-500 hover:text-white"
            >
              Add a New Listing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
