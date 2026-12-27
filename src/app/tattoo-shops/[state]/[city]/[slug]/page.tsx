export const dynamic = "force-dynamic";

import { notFound, permanentRedirect } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { JsonLd, localBusinessJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/JsonLd";
import { getListingFaqData, ListingFaq } from "@/components/listing/ListingFaq";
import { ShareButtons } from "@/components/listing/ShareButtons";
import { getListingBySlug, getRelatedListings, getCategoriesForCity, getAdjacentListings } from "@/lib/queries";
import { listingPageMeta, fullMeta } from "@/lib/seo";
import { ensureHttps, externalUrl } from "@/lib/utils";
import { cityHref, formatPhone, hasStylePage, listingUrl, streetAddress } from "@/lib/utils";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PrevNextNav } from "@/components/listing/PrevNextNav";
import { ClaimButton } from "@/components/listing/ClaimButton";
import { AdminDeleteButton } from "@/components/listing/AdminDeleteButton";
import { MapEmbed } from "@/components/listing/MapEmbed";
import { PhotoGallery } from "@/components/listing/PhotoGallery";
import { ViewTracker } from "@/components/listing/ViewTracker";
import { TrackedLink } from "@/components/listing/TrackedLink";
import { OpenStatus } from "@/components/OpenStatus";
import type { Metadata } from "next";

type Props = { params: Promise<{ state: string; city: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing || listing.status !== "active") return {};
  const photos = listing.photos as string[] | null;
  const meta = listingPageMeta(
    listing.name,
    listing.city.name,
    listing.city.state.abbreviation,
    {
      styles: listing.categories.map((c) => c.category.name),
      acceptsWalkIns: listing.acceptsWalkIns,
      googleRating: listing.googleRating,
      googleReviewCount: listing.googleReviewCount,
      hasHours: Object.keys((listing.hours as object | null) ?? {}).length > 0,
      hasPhotos: Boolean(photos?.length),
      hasPhone: Boolean(listing.phone),
    }
  );
  const ogImage = photos?.[0] ? ensureHttps(photos[0]) : undefined;
  return fullMeta({
    ...meta,
    url: listingUrl(listing),
    image: ogImage,
  });
}


export default async function ListingPage({ params }: Props) {
  const { state, city, slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) notFound();

  const session = await auth();

  // Only owners and admins can view non-active listings
  if (listing.status !== "active") {
    const isOwner = listing.ownerId != null && session && listing.ownerId === parseInt(session.user.id);
    const isAdmin = session?.user.role === "admin";
    if (!isOwner && !isAdmin) notFound();
  }

  // One address per shop: the right slug under the wrong city goes to the real page
  if (listing.city.slug !== city || listing.city.state.slug !== state) {
    permanentRedirect(listingUrl(listing));
  }

  let existingClaimStatus: "pending" | "approved" | "denied" | null = null;
  const isOwned = !!listing.ownerId && listing.ownerId === (session ? parseInt(session.user.id) : -1);

  if (session) {
    const existingClaim = await prisma.claim.findUnique({
      where: {
        userId_listingId: {
          userId: parseInt(session.user.id),
          listingId: listing.id,
        },
      },
      select: { status: true },
    });
    if (existingClaim) {
      existingClaimStatus = existingClaim.status;
    }
  }

  const stateSlug = listing.city.state.slug;
  const citySlug = listing.city.slug;
  const hours = listing.hours as Record<string, string> | null;
  const photos = listing.photos as string[] | null;
  const rawArtists = listing.artists as unknown[] | null;
  const artists = rawArtists
    ? rawArtists.map((a) =>
        typeof a === "string"
          ? { name: a, instagramUrl: "" }
          : { name: String((a as { name: unknown }).name), instagramUrl: externalUrl(String((a as { instagramUrl?: unknown }).instagramUrl ?? "")) ?? "" }
      )
    : null;
  const website = externalUrl(listing.website);
  const facebookUrl = externalUrl(listing.facebookUrl);
  const instagramUrl = externalUrl(listing.instagramUrl);
  const services = listing.services as string[] | null;

  const street = streetAddress(listing.address, listing.city.name, listing.city.state.abbreviation);
  const cityLine = [`${listing.city.name}, ${listing.city.state.abbreviation}`, listing.zipCode]
    .filter(Boolean)
    .join(" ");
  const fullAddress = street ? `${street}, ${cityLine}` : cityLine;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${listing.name}, ${fullAddress}`)}`;

  const [related, cityCategories, adjacentListings, cityListings] = await Promise.all([
    getRelatedListings(listing.id, listing.cityId, listing.city.stateId, 6),
    getCategoriesForCity(listing.cityId),
    getAdjacentListings(listing.id, listing.cityId),
    prisma.listing.count({ where: { cityId: listing.cityId, status: "active" } }),
  ]);

  // Link to a city's style page only when it's a real page. Small cities redirect
  // to the state page, which would lose the style the visitor tapped.
  const localStyles = cityCategories.filter((c) => hasStylePage(cityListings, c._count.listings));
  const localStyleSlugs = new Set(localStyles.map((c) => c.slug));
  const styleHref = (style: string) =>
    localStyleSlugs.has(style)
      ? `/tattoo-shops/${stateSlug}/${citySlug}/style/${style}`
      : `/categories/${style}`;
  const cityLink = cityHref(stateSlug, citySlug, cityListings);

  const listingFaqs = getListingFaqData({
    name: listing.name,
    city: listing.city.name,
    stateAbbr: listing.city.state.abbreviation,
    categories: listing.categories.map(({ category }) => category.name),
    acceptsWalkIns: listing.acceptsWalkIns,
    piercingServices: listing.piercingServices,
    tattooRemoval: listing.tattooRemoval,
    hourlyRateMin: listing.hourlyRateMin,
    hourlyRateMax: listing.hourlyRateMax,
    googleRating: listing.googleRating,
    googleReviewCount: listing.googleReviewCount,
    hours,
    address: street ? fullAddress : null,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ViewTracker listingId={listing.id} />
      <JsonLd
        data={localBusinessJsonLd({
          name: listing.name,
          slug: listing.slug,
          stateSlug,
          citySlug,
          description: listing.description,
          address: street,
          city: listing.city.name,
          state: listing.city.state.abbreviation,
          zipCode: listing.zipCode,
          phone: listing.phone,
          email: listing.email,
          website,
          latitude: listing.latitude,
          longitude: listing.longitude,
          hours,
          priceRange: listing.priceRange,
          photos,
          categories: listing.categories.map(({ category }) => category.name),
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { label: listing.city.state.name, href: `/tattoo-shops/${stateSlug}` },
          ...(cityLink.includes("#") ? [] : [{ label: listing.city.name, href: cityLink }]),
          { label: listing.name },
        ])}
      />
      {listingFaqs.length > 0 && <JsonLd data={faqJsonLd(listingFaqs)} />}

      <Breadcrumbs
        items={[
          { label: "Tattoo Shops", href: "/tattoo-shops" },
          { label: listing.city.state.name, href: `/tattoo-shops/${stateSlug}` },
          { label: listing.city.name, href: cityLink },
          { label: listing.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Header */}
          <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
                    {listing.name}
                  </h1>
                  {session?.user.role === "admin" && (
                    <>
                      <Link
                        href={`/dashboard/listings/${listing.id}/edit`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-500/20 dark:text-teal-400"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                        </svg>
                        Edit
                      </Link>
                      <AdminDeleteButton listingId={listing.id} />
                    </>
                  )}
                </div>
                <p className="mt-1 text-stone-600 dark:text-stone-400">
                  {fullAddress}
                </p>
                {!listing.ownerId && (
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    Own this shop?{" "}
                    <Link
                      href={session ? "#claim" : `/register?callbackUrl=${encodeURIComponent(`${listingUrl(listing)}#claim`)}`}
                      className="font-medium text-teal-700 underline hover:text-teal-700"
                    >
                      Claim it free
                    </Link>
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {listing.ownerId && (
                  <span className="flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Claimed
                  </span>
                )}
                {listing.featured && (
                  <span className="rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-stone-900">Featured</span>
                )}
                <ShareButtons
                  path={`/tattoo-shops/${stateSlug}/${citySlug}/${listing.slug}`}
                  title={`${listing.name} — Tattoo Shop in ${listing.city.name}, ${listing.city.state.abbreviation}`}
                />
              </div>
            </div>

            {listing.googleRating ? (
              <div className="mt-4 flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={
                        i < Math.round(listing.googleRating!)
                          ? "text-amber-500"
                          : "text-stone-300 dark:text-stone-600"
                      }
                    >
                      &#9733;
                    </span>
                  ))}
                </div>
                <span className="font-semibold">{listing.googleRating}</span>
                {listing.googleReviewCount && (
                  <span className="text-sm text-stone-500">
                    ({listing.googleReviewCount} Google reviews)
                  </span>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">Not rated</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {listing.categories.map(({ category }) => (
                <Link
                  key={category.id}
                  href={styleHref(category.slug)}
                >
                  <Badge variant="default">{category.name}</Badge>
                </Link>
              ))}
            </div>

          {/* Mobile-only Contact Bar */}
          <div className="mt-5 flex flex-wrap items-center gap-3 lg:hidden">
            {listing.featured && listing.ctaUrl && listing.ctaLabel && (
              <TrackedLink listingId={listing.id} clickType="cta" href={listing.ctaUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-900 shadow-sm transition-colors hover:bg-amber-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
                {listing.ctaLabel}
              </TrackedLink>
            )}
            {listing.phone && (
              <TrackedLink listingId={listing.id} clickType="phone" href={`tel:${listing.phone}`} className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {formatPhone(listing.phone)}
              </TrackedLink>
            )}
            {website && (
              <TrackedLink listingId={listing.id} clickType="website" href={website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-stone-600 dark:text-stone-300">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
                Website
              </TrackedLink>
            )}
            {facebookUrl && (
              <TrackedLink listingId={listing.id} clickType="facebook" href={facebookUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-[#1877F2] hover:text-[#1877F2] dark:border-stone-600 dark:text-stone-300">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                Facebook
              </TrackedLink>
            )}
            {instagramUrl && (
              <TrackedLink listingId={listing.id} clickType="instagram" href={instagramUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-pink-500 hover:text-pink-500 dark:border-stone-600 dark:text-stone-300">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
                Instagram
              </TrackedLink>
            )}
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-stone-600 dark:text-stone-300">
              Directions
            </a>
            {listing.email && (
              <a href={`mailto:${listing.email}`} className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-stone-600 dark:text-stone-300">
                Email
              </a>
            )}
          </div>

          </div>

          {/* Photos */}
          {photos && photos.length > 0 && (
            <PhotoGallery photos={photos} featured={listing.featured} shopName={listing.name} />
          )}

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-6 empty:hidden [&>*:first-child]:mt-0">
            {listing.description && (
              <div className="mt-6">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  About
                </h2>
                <p className="mt-2 leading-relaxed text-stone-600 dark:text-stone-400">
                  {listing.description}
                </p>
              </div>
            )}

            {/* Artists */}
            {artists && artists.length > 0 && (
              <div className="mt-6">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Artists
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {artists.map((artist) => (
                    <span
                      key={artist.name}
                      className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                    >
                      <svg className="h-4 w-4 text-stone-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                      {artist.name}
                      {artist.instagramUrl && (
                        <a
                          href={artist.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="ml-0.5 text-pink-500 transition-colors hover:text-pink-600"
                          title={`${artist.name} on Instagram`}
                        >
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                          </svg>
                        </a>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Features */}
            <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
              {(listing.hourlyRateMin || listing.hourlyRateMax) && (
                <div className="rounded-lg bg-stone-100 px-3 py-1.5 text-sm dark:bg-stone-800">
                  {listing.hourlyRateMin && listing.hourlyRateMax
                    ? `$${listing.hourlyRateMin}–$${listing.hourlyRateMax}/hr`
                    : listing.hourlyRateMin
                      ? `From $${listing.hourlyRateMin}/hr`
                      : `Up to $${listing.hourlyRateMax}/hr`}
                </div>
              )}
              {listing.acceptsWalkIns && (
                <div className="rounded-lg bg-green-100 px-3 py-1.5 text-sm text-green-800 dark:bg-green-900 dark:text-green-200">
                  Walk-ins Welcome
                </div>
              )}
              {listing.piercingServices && (
                <div className="rounded-lg bg-stone-200 px-3 py-1.5 text-sm text-stone-700 dark:bg-stone-700 dark:text-stone-300">
                  Piercing Services
                </div>
              )}
              {listing.tattooRemoval && (
                <div className="rounded-lg bg-stone-200 px-3 py-1.5 text-sm text-stone-700 dark:bg-stone-700 dark:text-stone-300">
                  Tattoo Removal
                </div>
              )}
              {services && services
                .filter((s) => !/^(tattooing|tattoos?|custom (tattoo|design)s?)$/i.test(s))
                .map((s) => (
                <div key={s} className="rounded-lg bg-stone-200 px-3 py-1.5 text-sm capitalize text-stone-700">
                  {s}
                </div>
              ))}
            </div>
          </div>

          {/* Map */}
          {listing.latitude && listing.longitude && (
            <MapEmbed
              latitude={listing.latitude}
              longitude={listing.longitude}
              name={listing.name}
            />
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Contact Info — hidden on mobile (shown inline above) */}
          <div className="hidden rounded-xl border border-stone-200 bg-white p-6 lg:block dark:border-stone-700 dark:bg-stone-900">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Contact
            </h2>
            {listing.featured && listing.ctaUrl && listing.ctaLabel && (
              <TrackedLink listingId={listing.id} clickType="cta" href={listing.ctaUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-stone-900 shadow-sm transition-colors hover:bg-amber-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
                {listing.ctaLabel}
              </TrackedLink>
            )}
            <div className="mt-4 space-y-3">
              {listing.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <svg className="h-5 w-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <TrackedLink listingId={listing.id} clickType="phone" href={`tel:${listing.phone}`} className="text-teal-700 hover:underline">
                    {formatPhone(listing.phone)}
                  </TrackedLink>
                </div>
              )}
              {website && (
                <div className="flex items-center gap-3 text-sm">
                  <svg className="h-5 w-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                  <TrackedLink listingId={listing.id} clickType="website" href={website} target="_blank" rel="noopener noreferrer nofollow" className="text-teal-700 hover:underline">
                    Visit Website
                  </TrackedLink>
                </div>
              )}
              {facebookUrl && (
                <div className="flex items-center gap-3 text-sm">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  <TrackedLink listingId={listing.id} clickType="facebook" href={facebookUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-teal-700 hover:underline">
                    Facebook
                  </TrackedLink>
                </div>
              )}
              {instagramUrl && (
                <div className="flex items-center gap-3 text-sm">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                    <defs>
                      <linearGradient id="ig-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FD5" />
                        <stop offset="50%" stopColor="#FF543E" />
                        <stop offset="100%" stopColor="#C837AB" />
                      </linearGradient>
                    </defs>
                    <path fill="url(#ig-gradient)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                  <TrackedLink listingId={listing.id} clickType="instagram" href={instagramUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-teal-700 hover:underline">
                    Instagram
                  </TrackedLink>
                </div>
              )}
              {listing.email && (
                <div className="flex items-center gap-3 text-sm">
                  <svg className="h-5 w-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l9 6 9-6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
                  </svg>
                  <a href={`mailto:${listing.email}`} className="min-w-0 break-words text-teal-700 hover:underline">
                    {listing.email}
                  </a>
                </div>
              )}
              {street && (
                <div className="flex items-start gap-3 text-sm">
                  <svg className="mt-0.5 h-5 w-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-stone-600 dark:text-stone-400">
                    {street}
                    <br />
                    {cityLine}
                    <br />
                    <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="text-teal-700 hover:underline">
                      Get directions
                    </a>
                  </span>
                </div>
              )}
              {!street && (
                <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="block text-sm text-teal-700 hover:underline">
                  Find it on Google Maps
                </a>
              )}
            </div>
          </div>

          {/* Hours */}
          {hours && (
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Hours
                </h2>
                <OpenStatus
                  hours={hours}
                  state={listing.city.state.abbreviation}
                  className="rounded-full px-2.5 py-1 text-xs font-semibold"
                  openClass="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                  closedClass="bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                />
              </div>
              <div className="mt-4 space-y-2">
                {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
                  .map((day) => [day, hours[day] || "closed"] as const)
                  .map(([day, time]) => (
                  <div
                    key={day}
                    className="flex justify-between text-sm"
                  >
                    <span className="capitalize text-stone-600 dark:text-stone-400">
                      {day}
                    </span>
                    <span
                      className={
                        time === "closed"
                          ? "text-red-500"
                          : "font-medium text-stone-900 dark:text-stone-100"
                      }
                    >
                      {time === "closed" ? "Closed" : time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Claim this Business */}
          {(!listing.ownerId || isOwned) && (
          <div id="claim" className="scroll-mt-24">
            <ClaimButton
              listingId={listing.id}
              listingSlug={listing.slug}
              citySlug={citySlug}
              stateSlug={stateSlug}
              existingClaimStatus={existingClaimStatus}
              isOwned={isOwned}
            />
          </div>
          )}

          {/* Premium upsell — only shown to the verified owner of this listing */}
          {isOwned && !listing.featured && (
            <div className="rounded-xl border-2 border-amber-300/60 bg-gradient-to-br from-amber-50 via-white to-amber-50/30 p-5 dark:border-amber-700/40 dark:from-amber-950/20 dark:via-stone-900 dark:to-amber-950/10">
              <div className="flex items-center gap-2">
                <span className="text-lg text-amber-500">&#9733;</span>
                <h2 className="font-semibold text-stone-900 dark:text-stone-100">
                  Boost your listing
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Get a <strong className="text-amber-600 dark:text-amber-400">Featured</strong> badge, priority placement in search, 24 photos, and a custom booking button for <strong>$14/mo</strong>, or $9/mo billed yearly.
              </p>
              <Link
                href="/dashboard/upgrade"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-amber-400"
              >
                Boost Your Listing
              </Link>
              <p className="mt-2 text-center text-xs text-stone-500 dark:text-stone-500">
                Cancel anytime. No long-term contracts.
              </p>
            </div>
          )}
        </div>
      </div>

      <PrevNextNav prev={adjacentListings.prev} next={adjacentListings.next} />

      {/* Related Listings */}
      {related.listings.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-stone-900 dark:text-stone-100">
            {related.allSameCity
              ? `Other Tattoo Shops in ${listing.city.name}`
              : `More Tattoo Shops in ${listing.city.state.name}`}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.listings.map((shop) => (
              <Link
                key={shop.id}
                href={listingUrl(shop)}
                className="rounded-xl border border-stone-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-stone-700 dark:bg-stone-900"
              >
                <h3 className="font-semibold text-stone-900 dark:text-stone-100">
                  {shop.name}
                </h3>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  {shop.city.name}, {shop.city.state.abbreviation}
                </p>
                {shop.googleRating && (
                  <p className="mt-1 text-sm text-amber-500">
                    {"★".repeat(Math.round(shop.googleRating))} {shop.googleRating}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Popular Styles in City */}
      {localStyles.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-stone-900 dark:text-stone-100">
            Popular Styles in {listing.city.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {localStyles.map((cat) => (
              <Link
                key={cat.id}
                href={`/tattoo-shops/${stateSlug}/${citySlug}/style/${cat.slug}`}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:border-teal-500 dark:hover:text-teal-400"
              >
                {cat.name} ({cat._count.listings})
              </Link>
            ))}
          </div>
        </section>
      )}

      <ListingFaq faqs={listingFaqs} />
    </div>
  );
}
