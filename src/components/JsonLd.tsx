import type { BreadcrumbItem } from "@/types";
import { parseDayHours } from "@/lib/hours";

const SITE_URL = "https://inklinktattoofinder.com";
const SITE_NAME = "InkLink Tattoo Finder";

type JsonLdProps = {
  data: Record<string, unknown>;
};

export function JsonLd({ data }: JsonLdProps) {
  // Escaping "<" stops shop text such as "</script>" from breaking out of the tag
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

// --- Helpers ---

const DAY_MAP: Record<string, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

function toClock(minutes: number): string {
  const m = Math.min(minutes, 1439); // schema.org uses 23:59 for the end of the day
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

const PRICE_SYMBOL: Record<string, string> = {
  budget: "$",
  moderate: "$$",
  premium: "$$$",
  luxury: "$$$$",
};

// --- Schema generators ---

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    email: "inklinktattoofinder@gmail.com",
    logo: `${SITE_URL}/icon`,
    image: `${SITE_URL}/opengraph-image`,
    description:
      "InkLink Tattoo Finder is the premier directory for finding tattoo artists and shops across the United States.",
  };
}

export function localBusinessJsonLd(listing: {
  name: string;
  slug: string;
  stateSlug: string;
  citySlug: string;
  description?: string | null;
  address?: string | null;
  city: string;
  state: string;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  googleRating?: number | null;
  googleReviewCount?: number | null;
  hours?: Record<string, string> | null;
  priceRange?: string | null;
  photos?: string[] | null;
  categories?: string[];
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TattooParlor",
    name: listing.name,
    description: listing.description,
    url: `${SITE_URL}/tattoo-shops/${listing.stateSlug}/${listing.citySlug}/${listing.slug}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: listing.address,
      addressLocality: listing.city,
      addressRegion: listing.state,
      postalCode: listing.zipCode,
      addressCountry: "US",
    },
  };

  if (listing.phone) data.telephone = listing.phone;
  if (listing.email) data.email = listing.email;
  if (listing.website) data.sameAs = listing.website;
  if (listing.priceRange) data.priceRange = PRICE_SYMBOL[listing.priceRange] || listing.priceRange;

  if (listing.latitude && listing.longitude) {
    data.geo = {
      "@type": "GeoCoordinates",
      latitude: listing.latitude,
      longitude: listing.longitude,
    };
  }

  if (listing.googleRating && listing.googleReviewCount) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: listing.googleRating,
      reviewCount: listing.googleReviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  if (listing.photos && listing.photos.length > 0) {
    data.image = listing.photos;
  }

  if (listing.categories && listing.categories.length > 0) {
    data.keywords = listing.categories.join(", ");
  }

  // Opening hours
  if (listing.hours) {
    const specs: Record<string, unknown>[] = [];
    for (const [day, time] of Object.entries(listing.hours)) {
      const dayOfWeek = DAY_MAP[day.toLowerCase()];
      if (!dayOfWeek) continue;
      for (const { open, close } of parseDayHours(time) ?? []) {
        specs.push({
          "@type": "OpeningHoursSpecification",
          dayOfWeek,
          opens: toClock(open),
          closes: toClock(close),
        });
      }
    }
    if (specs.length > 0) data.openingHoursSpecification = specs;
  }

  return data;
}

export function breadcrumbJsonLd(
  items: { name: string; url: string }[] | BreadcrumbItem[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => {
      const name = "name" in item ? item.name : item.label;
      const url = "url" in item ? item.url : item.href ? `${SITE_URL}${item.href}` : undefined;
      const element: Record<string, unknown> = {
        "@type": "ListItem",
        position: i + 1,
        name,
      };
      if (url) {
        element.item = url;
      }
      return element;
    }),
  };
}

export function collectionPageJsonLd({
  name,
  description,
  url,
}: {
  name: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: `${SITE_URL}${url}`,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function searchResultsPageJsonLd(query?: string) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SearchResultsPage",
    name: query ? `Search results for "${query}"` : "Search Tattoo Shops",
    url: `${SITE_URL}/search${query ? `?q=${encodeURIComponent(query)}` : ""}`,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
  return data;
}

export function webPageJsonLd({
  name,
  description,
  url,
  type = "WebPage",
}: {
  name: string;
  description: string;
  url: string;
  type?: "AboutPage" | "ContactPage" | "WebPage";
}) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    name,
    description,
    url: `${SITE_URL}${url}`,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function articleJsonLd({
  title,
  description,
  url,
  image,
  publishedAt,
  updatedAt,
  authorName,
}: {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  publishedAt: string;
  updatedAt: string;
  authorName: string;
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    url: `${SITE_URL}${url}`,
    datePublished: publishedAt,
    dateModified: updatedAt,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon`,
      },
    },
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
  if (image) {
    data.image = image;
  }
  return data;
}

export function itemListJsonLd(
  items: { name: string; url: string; position: number }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item) => ({
      "@type": "ListItem",
      position: item.position,
      name: item.name,
      url: item.url,
    })),
  };
}

export function faqPageJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
