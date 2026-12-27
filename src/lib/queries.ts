import { prisma } from "./db";
import { ITEMS_PER_PAGE, CITY_PAGE_MIN_LISTINGS, STYLE_PAGE_MIN_LISTINGS } from "./utils";
import { haversineDistance, boundingBox } from "./geo";
import { unstable_cache } from "next/cache";
import type { ListingStatus, Prisma } from "@prisma/client";

// ── Aggregate Counts ─────────────────────────────────────

export async function getTotalListingCount(): Promise<number> {
  try {
    return await prisma.listing.count({ where: { status: "active" } });
  } catch {
    // DB unavailable at build time — return fallback; ISR will update on first request
    return 3000;
  }
}

/** Round a count down to the nearest 100 and add "+", e.g. 3147 → "3,100+" */
export function formatApproxCount(count: number): string {
  const rounded = Math.floor(count / 100) * 100;
  return `${rounded.toLocaleString("en-US")}+`;
}

// ── States ──────────────────────────────────────────────

export async function getAllStates() {
  return prisma.state.findMany({
    include: {
      _count: {
        select: {
          cities: { where: { listings: { some: { status: "active" } } } },
          listings: { where: { status: "active" } },
        },
      },
    },
    orderBy: { name: "asc" },
  });
}

export async function getStateBySlug(slug: string) {
  return prisma.state.findUnique({
    where: { slug },
    include: {
      _count: {
        select: {
          cities: { where: { listings: { some: { status: "active" } } } },
          listings: { where: { status: "active" } },
        },
      },
    },
  });
}

// ── Cities ──────────────────────────────────────────────

export async function getCitiesByState(stateId: number) {
  return prisma.city.findMany({
    where: {
      stateId,
      listings: { some: { status: "active" } },
    },
    include: {
      state: true,
      _count: {
        select: {
          listings: { where: { status: "active" } },
        },
      },
    },
    orderBy: { listings: { _count: "desc" } },
  });
}

export async function getCityBySlug(citySlug: string, stateSlug: string) {
  const state = await prisma.state.findUnique({ where: { slug: stateSlug } });
  if (!state) return null;
  return prisma.city.findFirst({
    where: { slug: citySlug, stateId: state.id },
    include: {
      state: true,
      _count: {
        select: {
          listings: { where: { status: "active" } },
        },
      },
    },
  });
}

export async function getTopCities(limit = 20) {
  return prisma.city.findMany({
    include: {
      state: true,
      _count: {
        select: {
          listings: { where: { status: "active" } },
        },
      },
    },
    orderBy: { listings: { _count: "desc" } },
    take: limit,
  });
}

// ── Categories ──────────────────────────────────────────

export async function getAllCategories() {
  return prisma.category.findMany({
    include: {
      _count: { select: { listings: { where: { listing: { status: "active" } } } } },
    },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getCategoryBySlug(slug: string) {
  return prisma.category.findUnique({
    where: { slug },
    include: {
      _count: { select: { listings: { where: { listing: { status: "active" } } } } },
    },
  });
}

export async function getCategoriesForCity(cityId: number) {
  return prisma.category.findMany({
    where: {
      listings: {
        some: {
          listing: { cityId, status: "active" },
        },
      },
    },
    include: {
      _count: {
        select: {
          listings: {
            where: {
              listing: { cityId, status: "active" },
            },
          },
        },
      },
    },
    orderBy: { sortOrder: "asc" },
  });
}

// ── Listings ────────────────────────────────────────────

export async function getListingById(id: number) {
  return prisma.listing.findUnique({
    where: { id },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
  });
}

export async function getListingBySlug(slug: string) {
  return prisma.listing.findUnique({
    where: { slug },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
  });
}

export async function getListingsByCity(
  cityId: number,
  page = 1,
  perPage = ITEMS_PER_PAGE
) {
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where: { cityId, status: "active" },
      include: {
        city: { include: { state: true } },
        state: true,
        categories: { include: { category: true } },
      },
      orderBy: [{ featured: "desc" }, { googleRating: { sort: "desc", nulls: "last" } }, { id: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.listing.count({ where: { cityId, status: "active" } }),
  ]);
  return { listings, total, totalPages: Math.ceil(total / perPage) };
}

export async function getListingsByCityAndCategory(
  cityId: number,
  categoryId: number,
  page = 1,
  perPage = ITEMS_PER_PAGE
) {
  const where = {
    cityId,
    status: "active" as ListingStatus,
    categories: { some: { categoryId } },
  };
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        city: { include: { state: true } },
        state: true,
        categories: { include: { category: true } },
      },
      orderBy: [{ featured: "desc" }, { googleRating: { sort: "desc", nulls: "last" } }, { id: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.listing.count({ where }),
  ]);
  return { listings, total, totalPages: Math.ceil(total / perPage) };
}

export async function countListingsByCityAndCategory(
  cityId: number,
  categoryId: number
) {
  return prisma.listing.count({
    where: { cityId, status: "active", categories: { some: { categoryId } } },
  });
}

export async function getFeaturedListings(limit = 6) {
  return prisma.listing.findMany({
    where: { status: "active", featured: true },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
    orderBy: [{ googleRating: { sort: "desc", nulls: "last" } }, { id: "asc" }],
    take: limit,
  });
}

export async function getRecentListings(limit = 6) {
  return prisma.listing.findMany({
    where: { status: "active" },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function searchListings(params: {
  q?: string;
  citySlug?: string;
  categorySlug?: string;
  walkIns?: string;
  sort?: string;
  page?: number;
  perPage?: number;
}) {
  const { q, citySlug, categorySlug, walkIns, sort, page = 1, perPage = ITEMS_PER_PAGE } = params;

  const where: Record<string, unknown> = { status: "active" as ListingStatus };

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { city: { name: { contains: q, mode: "insensitive" } } },
      { state: { name: { contains: q, mode: "insensitive" } } },
      { zipCode: { contains: q, mode: "insensitive" } },
    ];
  }

  if (citySlug) {
    const city = await prisma.city.findFirst({ where: { slug: citySlug } });
    if (city) where.cityId = city.id;
  }

  if (categorySlug) {
    // The filter sends several styles as "realism,fine-line"
    where.categories = { some: { category: { slug: { in: categorySlug.split(",") } } } };
  }

  if (walkIns === "true") {
    where.acceptsWalkIns = true;
  }

  let orderBy: Record<string, unknown>[] = [
    { featured: "desc" },
    { ownerId: { sort: "desc", nulls: "last" } },
    { googleRating: { sort: "desc", nulls: "last" } },
  ];
  if (sort === "name") orderBy = [{ name: "asc" }];
  if (sort === "rating") orderBy = [{ googleRating: { sort: "desc", nulls: "last" } }, { googleReviewCount: { sort: "desc", nulls: "last" } }];
  if (sort === "newest") orderBy = [{ createdAt: "desc" }];

  orderBy.push({ id: "asc" }); // stable paging

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        city: { include: { state: true } },
        state: true,
        categories: { include: { category: true } },
      },
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.listing.count({ where }),
  ]);

  return { listings, total, totalPages: Math.ceil(total / perPage) };
}

// ── Claims & Ownership ─────────────────────────────────

export async function getClaimsByUser(userId: number) {
  return prisma.claim.findMany({
    where: { userId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      listing: {
        include: {
          city: { include: { state: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOwnedListings(userId: number) {
  return prisma.listing.findMany({
    where: { ownerId: userId, status: { in: ["active", "pending"] } },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPendingClaims() {
  return prisma.claim.findMany({
    where: { status: "pending" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      listing: {
        include: {
          city: { include: { state: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function getAllClaims() {
  return prisma.claim.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      listing: {
        include: {
          city: { include: { state: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

// ── Pillar Page Queries ────────────────────────────────

export async function getAllListingsByCity(cityId: number) {
  return prisma.listing.findMany({
    where: { cityId, status: "active" },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
    orderBy: [{ featured: "desc" }, { googleRating: { sort: "desc", nulls: "last" } }, { ownerId: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  });
}

export async function getStateStats(stateId: number) {
  const [listingCount, cityCount, avgRating] = await Promise.all([
    prisma.listing.count({ where: { stateId, status: "active" } }),
    prisma.city.count({ where: { stateId, listings: { some: { status: "active" } } } }),
    prisma.listing.aggregate({
      where: { stateId, status: "active", googleRating: { not: null } },
      _avg: { googleRating: true },
    }),
  ]);
  return {
    listingCount,
    cityCount,
    avgRating: avgRating._avg.googleRating
      ? Math.round(avgRating._avg.googleRating * 10) / 10
      : null,
  };
}

export async function getCityStats(cityId: number) {
  const [listingCount, walkInCount, avgRating] = await Promise.all([
    prisma.listing.count({ where: { cityId, status: "active" } }),
    prisma.listing.count({ where: { cityId, status: "active", acceptsWalkIns: true } }),
    prisma.listing.aggregate({
      where: { cityId, status: "active", googleRating: { not: null } },
      _avg: { googleRating: true },
    }),
  ]);
  return {
    listingCount,
    walkInCount,
    avgRating: avgRating._avg.googleRating
      ? Math.round(avgRating._avg.googleRating * 10) / 10
      : null,
  };
}

// ── For static params ───────────────────────────────────

export async function getAllStateSlugs() {
  const states = await prisma.state.findMany({ select: { slug: true } });
  return states.map((s) => s.slug);
}

export async function getAllCitySlugs() {
  const cities = await prisma.city.findMany({
    select: { slug: true, state: { select: { slug: true } } },
  });
  return cities.map((c) => ({ city: c.slug, state: c.state.slug }));
}

export async function getAllListingSlugs() {
  const listings = await prisma.listing.findMany({
    where: { status: "active" },
    select: {
      slug: true,
      city: { select: { slug: true, state: { select: { slug: true } } } },
    },
  });
  return listings.map((l) => ({
    slug: l.slug,
    citySlug: l.city.slug,
    stateSlug: l.city.state.slug,
  }));
}

export async function getListingsByCategoryNational(
  categoryId: number,
  page = 1,
  perPage = ITEMS_PER_PAGE
) {
  const where = {
    status: "active" as ListingStatus,
    categories: { some: { categoryId } },
  };
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        city: { include: { state: true } },
        state: true,
        categories: { include: { category: true } },
      },
      orderBy: [{ featured: "desc" }, { googleRating: { sort: "desc", nulls: "last" } }, { id: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.listing.count({ where }),
  ]);
  return { listings, total, totalPages: Math.ceil(total / perPage) };
}

// ── Adjacent Listing Navigation ──────────────────────────

export async function getAdjacentListings(listingId: number, cityId: number) {
  const listings = await prisma.listing.findMany({
    where: { cityId, status: "active" },
    select: {
      id: true,
      slug: true,
      name: true,
      featured: true,
      googleRating: true,
      ownerId: true,
      city: { select: { slug: true, state: { select: { slug: true } } } },
    },
    orderBy: [
      { featured: "desc" },
      { googleRating: { sort: "desc", nulls: "last" } },
      { ownerId: { sort: "desc", nulls: "last" } },
      { id: "asc" },
    ],
  });

  const idx = listings.findIndex((l) => l.id === listingId);
  if (idx === -1) return { prev: null, next: null };

  const pick = (i: number) => {
    const l = listings[i];
    return { slug: l.slug, name: l.name, city: l.city };
  };

  return {
    prev: idx > 0 ? pick(idx - 1) : null,
    next: idx < listings.length - 1 ? pick(idx + 1) : null,
  };
}

// ── Internal Linking Queries ─────────────────────────────

/** Other shops to suggest: same city first, topped up from the same state. */
export async function getRelatedListings(
  listingId: number,
  cityId: number,
  stateId: number,
  limit = 6
) {
  const find = (where: Prisma.ListingWhereInput, take: number) =>
    prisma.listing.findMany({
      where: { status: "active", id: { not: listingId }, ...where },
      include: { city: { include: { state: true } } },
      orderBy: [
        { googleRating: { sort: "desc", nulls: "last" } },
        { googleReviewCount: { sort: "desc", nulls: "last" } },
        { id: "asc" },
      ],
      take,
    });

  const sameCity = await find({ cityId }, limit);
  if (sameCity.length === limit) return { listings: sameCity, allSameCity: true };
  const sameState = await find({ stateId, cityId: { not: cityId } }, limit - sameCity.length);
  return { listings: [...sameCity, ...sameState], allSameCity: sameState.length === 0 };
}

/** Cities with the most shops in a style, limited to those with their own page for it. */
export async function getTopCitiesForCategory(categoryId: number, limit = 10) {
  const bigCities = await prisma.listing.groupBy({
    by: ["cityId"],
    where: { status: "active" },
    having: { cityId: { _count: { gte: CITY_PAGE_MIN_LISTINGS } } },
  });
  const cities = await prisma.city.findMany({
    where: { id: { in: bigCities.map((c) => c.cityId) } },
    include: {
      state: true,
      _count: {
        select: {
          listings: {
            where: {
              status: "active",
              categories: { some: { categoryId } },
            },
          },
        },
      },
    },
  });
  return cities
    .filter((c) => c._count.listings >= STYLE_PAGE_MIN_LISTINGS)
    .sort((a, b) => b._count.listings - a._count.listings || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export async function getPopularCategoriesInState(stateId: number, limit = 8) {
  const categories = await prisma.category.findMany({
    where: {
      listings: {
        some: {
          listing: { stateId, status: "active" },
        },
      },
    },
    include: {
      _count: {
        select: {
          listings: {
            where: {
              listing: { stateId, status: "active" },
            },
          },
        },
      },
    },
    orderBy: { sortOrder: "asc" },
    take: limit,
  });
  return categories;
}

export async function getTopCitiesWithListings(limit = 10) {
  return prisma.city.findMany({
    where: {
      listings: { some: { status: "active" } },
    },
    include: {
      state: true,
      _count: {
        select: {
          listings: { where: { status: "active" } },
        },
      },
    },
    orderBy: { listings: { _count: "desc" } },
    take: limit,
  });
}

export async function getTopStatesByListingCount(limit = 8) {
  return prisma.state.findMany({
    include: {
      _count: { select: { listings: { where: { status: "active" } } } },
    },
    orderBy: { listings: { _count: "desc" } },
    take: limit,
  });
}

/** Reads every style tag on the site, so the answer is kept for an hour. */
export const getPopularSearchCombos = unstable_cache(async (limit: number = 8) => {
  const combos = await prisma.listingCategory.findMany({
    where: { listing: { status: "active" } },
    select: {
      category: { select: { name: true, slug: true } },
      listing: {
        select: {
          city: {
            select: {
              name: true,
              slug: true,
              state: { select: { slug: true, abbreviation: true } },
            },
          },
        },
      },
    },
  });

  // Group by city+category and pick the most common combos
  const comboMap = new Map<string, { label: string; href: string; count: number }>();
  for (const c of combos) {
    const key = `${c.listing.city.state.slug}-${c.listing.city.slug}-${c.category.slug}`;
    if (!comboMap.has(key)) {
      comboMap.set(key, {
        label: `${c.category.name} tattoos in ${c.listing.city.name}, ${c.listing.city.state.abbreviation}`,
        href: `/tattoo-shops/${c.listing.city.state.slug}/${c.listing.city.slug}/style/${c.category.slug}`,
        count: 0,
      });
    }
    comboMap.get(key)!.count++;
  }

  return [...comboMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}, ["popular-search-combos"], { revalidate: 3600 });

// ── Batch Listings for Multiple Cities ───────────────────

/** Fetch all active listings for a set of city IDs (used for inlining small cities on state pages). */
export async function getListingsForCities(cityIds: number[]) {
  if (cityIds.length === 0) return [];
  return prisma.listing.findMany({
    where: { cityId: { in: cityIds }, status: "active" },
    include: {
      city: { include: { state: true } },
      state: true,
      categories: { include: { category: true } },
    },
    orderBy: [{ featured: "desc" }, { googleRating: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  });
}

// ── Proximity / Zip Code Search ──────────────────────────

/**
 * Find active listings near a lat/lng point within a radius.
 * Uses the shop's own coordinates where known, otherwise its city's.
 * Returns listings sorted by distance from the search point.
 */
export async function searchListingsNearby(params: {
  latitude: number;
  longitude: number;
  radiusMiles?: number;
  categorySlug?: string;
  walkIns?: string;
  sort?: string;
  page?: number;
  perPage?: number;
}) {
  const {
    latitude,
    longitude,
    radiusMiles = 50,
    categorySlug,
    walkIns,
    sort,
    page = 1,
    perPage = ITEMS_PER_PAGE,
  } = params;

  // Pre-filter cities using a bounding box at the DB level, then refine with Haversine
  const bbox = boundingBox(latitude, longitude, radiusMiles);

  const nearbyCities = await prisma.city.findMany({
    where: {
      latitude: { gte: bbox.minLat, lte: bbox.maxLat, not: null },
      longitude: { gte: bbox.minLng, lte: bbox.maxLng, not: null },
    },
    select: { id: true, name: true, latitude: true, longitude: true },
  });

  const citiesWithDistance = nearbyCities
    .map((city) => ({
      ...city,
      distance: haversineDistance(
        latitude,
        longitude,
        city.latitude!,
        city.longitude!
      ),
    }))
    .filter((city) => city.distance <= radiusMiles)
    .sort((a, b) => a.distance - b.distance);

  if (citiesWithDistance.length === 0) {
    return { listings: [], total: 0, totalPages: 0, nearestCities: [], distances: {} };
  }

  const cityIds = citiesWithDistance.map((c) => c.id);
  const cityDistanceMap = new Map(citiesWithDistance.map((c) => [c.id, c.distance]));

  // Build listing filter
  const where: Record<string, unknown> = {
    status: "active" as ListingStatus,
    cityId: { in: cityIds },
  };

  if (categorySlug) {
    // The filter sends several styles as "realism,fine-line"
    where.categories = { some: { category: { slug: { in: categorySlug.split(",") } } } };
  }

  if (walkIns === "true") {
    where.acceptsWalkIns = true;
  }

  const [allListings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        city: { include: { state: true } },
        state: true,
        categories: { include: { category: true } },
      },
    }),
    prisma.listing.count({ where }),
  ]);

  // Build a distance map keyed by listing id
  const listingDistances = new Map<number, number>();
  for (const listing of allListings) {
    listingDistances.set(
      listing.id,
      listing.latitude != null && listing.longitude != null
        ? haversineDistance(latitude, longitude, listing.latitude, listing.longitude)
        : cityDistanceMap.get(listing.cityId) ?? 999
    );
  }

  // Sort by distance from search point, then by rating
  const sortedListings = [...allListings].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "newest") return b.createdAt.getTime() - a.createdAt.getTime();
    if (sort === "rating") return (b.googleRating ?? 0) - (a.googleRating ?? 0);
    const distA = listingDistances.get(a.id) ?? 999;
    const distB = listingDistances.get(b.id) ?? 999;
    if (distA !== distB) return distA - distB;
    return (b.googleRating ?? 0) - (a.googleRating ?? 0);
  });

  // Paginate
  const start = (page - 1) * perPage;
  const paginatedListings = sortedListings.slice(start, start + perPage);

  // Return distances as a separate map (listing id -> miles)
  const distances: Record<number, number> = {};
  for (const listing of paginatedListings) {
    distances[listing.id] = Math.round((listingDistances.get(listing.id) ?? 999) * 10) / 10;
  }

  return {
    listings: paginatedListings,
    distances,
    total,
    totalPages: Math.ceil(total / perPage),
    nearestCities: citiesWithDistance.slice(0, 5).map((c) => ({
      id: c.id,
      name: c.name,
      distance: Math.round(c.distance * 10) / 10,
    })),
  };
}

/**
 * Trim a listing to what a card shows before sending it to the browser. Big
 * state and city pages carry hundreds of these.
 */
export function toCardListing<
  T extends {
    description: string | null;
    email: string | null;
    photos: Prisma.JsonValue;
    artists: Prisma.JsonValue;
    services: Prisma.JsonValue;
  },
>(listing: T): T {
  const { description } = listing;
  return {
    ...listing,
    description: description && description.length > 220 ? `${description.slice(0, 220).trimEnd()}…` : description,
    email: null,
    photos: Array.isArray(listing.photos) ? listing.photos.slice(0, 3) : null,
    artists: null,
    services: null,
  };
}
