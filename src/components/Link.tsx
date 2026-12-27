import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * next/link with prefetching off by default. Our pages render on demand, so a
 * prefetch carries almost no content, yet crawlers that run JavaScript fire one
 * for every link they see (most of the site's requests in December 2026).
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
