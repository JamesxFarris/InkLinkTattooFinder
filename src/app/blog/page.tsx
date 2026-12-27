export const dynamic = "force-dynamic";

import Link from "@/components/Link";
import { prisma } from "@/lib/db";
import { fullMeta } from "@/lib/seo";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd, breadcrumbJsonLd, collectionPageJsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";

export const metadata: Metadata = fullMeta({
  title: "Blog — Tattoo Tips, Guides & Industry Insights",
  description:
    "Read expert guides on tattoo costs, styles, aftercare, and finding the best artists. Stay informed with the latest from InkLink.",
  url: "/blog",
});

// Flash art that matches the post's subject, or the next one in rotation
const TOPIC_ART: [RegExp, string][] = [
  [/fine.?line/, "fine-line"], [/neo.?trad/, "neo-traditional"], [/japan|irezumi/, "japanese"], [/realis/, "realism"],
  [/watercolo/, "watercolor"], [/blackwork/, "blackwork"], [/tribal/, "tribal"], [/geometric/, "geometric"],
  [/minimal|small/, "minimalist"], [/dotwork/, "dotwork"], [/cover.?up/, "cover-up"], [/remov/, "tattoo-removal"],
  [/pierc/, "piercing-studio"], [/letter|script/, "script-lettering"], [/portrait/, "portrait"], [/traditional/, "traditional"],
];
const ROTATION = ["default", "flash-tattoos", "neo-traditional", "new-school", "biomechanical", "illustrative", "dotwork"];

function coverArt(slug: string, i: number) {
  return TOPIC_ART.find(([re]) => re.test(slug))?.[1] ?? ROTATION[i % ROTATION.length];
}

export default async function BlogIndexPage() {
  const posts = await prisma.blogPost.findMany({
    where: { status: "published", publishedAt: { not: null } },
    orderBy: { publishedAt: "desc" },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      publishedAt: true,
      author: { select: { name: true } },
    },
  });

  const breadcrumbs = [{ label: "Blog" }];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: "https://inklinktattoofinder.com" }, { name: "Blog", url: "https://inklinktattoofinder.com/blog" }])} />
      <JsonLd data={collectionPageJsonLd({ name: "Blog", description: "Tattoo tips, guides, and industry insights from InkLink.", url: "/blog" })} />

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl dark:text-stone-100">
        Blog
      </h1>
      <p className="mt-2 text-lg text-stone-500 dark:text-stone-400">
        Tattoo tips, cost guides, style breakdowns, and industry insights.
      </p>

      {posts.length === 0 ? (
        <div className="mt-12 rounded-xl border border-stone-200 bg-stone-50 p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <p className="text-stone-500 dark:text-stone-400">
            No posts yet. Check back soon!
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => {
            return (
              <article
                key={post.slug}
                className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:shadow-lg dark:border-stone-800 dark:bg-stone-900"
              >
                <Link href={`/blog/${post.slug}`} className="flex flex-1 flex-col">
                  <div className="flex h-40 items-center justify-center bg-[#F3E3C8]">
                    <CategoryIcon slug={coverArt(post.slug, i)} className="flash-fade h-36 w-36 transition-transform duration-300 group-hover:scale-105" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="mb-2 font-display text-xl font-bold leading-snug text-stone-900 group-hover:text-teal-700">
                      {post.title}
                    </h2>
                    <p className="flex-1 line-clamp-2 text-sm text-stone-500 dark:text-stone-400">
                      {post.excerpt}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-xs text-stone-500 dark:text-stone-500">
                      {post.author && <span>By {post.author.name}</span>}
                      <time dateTime={post.publishedAt!.toISOString()}>
                        {post.publishedAt!.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                    </div>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
