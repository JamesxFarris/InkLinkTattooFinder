"use server";

import { getListingsByCategoryNational, toCardListing } from "@/lib/queries";
import type { ListingWithRelations } from "@/types";

export async function loadMoreListings(
  categoryId: number,
  page: number,
  perPage: number
): Promise<{ listings: ListingWithRelations[]; hasMore: boolean }> {
  // Callable by anyone, so don't trust the numbers
  const id = Math.trunc(Number(categoryId)) || 0;
  const safePage = Math.min(500, Math.max(1, Math.trunc(Number(page)) || 1));
  const safePerPage = Math.min(48, Math.max(1, Math.trunc(Number(perPage)) || 24));
  const { listings, totalPages } = await getListingsByCategoryNational(id, safePage, safePerPage);
  return { listings: listings.map(toCardListing), hasMore: safePage < totalPages };
}
