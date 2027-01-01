# InkLink Tattoo Finder

A directory of 3,100+ tattoo shops in the U.S. I built it on my own with Next.js, TypeScript and Prisma, and it's live.

**[inklinktattoofinder.com](https://inklinktattoofinder.com)**

---

## Why this exists

Finding a tattoo shop online is harder than it should be. Google Maps shows you the closest one, and Instagram is hard to search by area. I wanted a fast directory where shop owners can claim and upgrade their own listing without a sales call.

## How it works

**SEO.** Every shop and city has a server-rendered page with schema.org `LocalBusiness` markup, dynamic Open Graph images, and a generated sitemap. Canonical URLs are normalized at the middleware layer because `www` vs non-`www` was splitting domain authority before I caught it. Pages are statically generated where possible and revalidated on write.

**Open now.** Each shop stores its hours in its local timezone, so the "Open Now" badge is computed per-request against the shop's tz, not the visitor's. Otherwise a shop in Hawaii would show the wrong status to someone in New York.

**Duplicate check.** When a shop owner submits a new listing, I run a fuzzy match (normalized name + geocoded address proximity) before letting it through. Stops the directory from filling up with "Bob's Tattoos" / "Bobs Tattoos LLC" / "Bob's Tattoo Shop" as three separate entries.

**Stripe + claim flow.** Owners can claim a listing for free, then upgrade to Premium for featured placement. The claim flow has to handle verification, prevent claim-jacking, and gracefully recover from Stripe webhook failures. Premium status is derived from subscription state, not a manually-set boolean, so cancellations roll back placement automatically.

**Embeddable badge.** Shops can drop a `<script>` snippet on their own site that renders their live InkLink rating. Cached aggressively, served from the edge.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) | SSR + static generation for SEO, file-based routing, image optimization |
| Language | TypeScript | Catches mistakes before they ship |
| DB | PostgreSQL + Prisma | Relational data (shops → artists → claims), Prisma keeps migrations honest |
| Payments | Stripe | Subscriptions, webhooks, customer portal |
| Email | Resend | Transactional email for claims & notifications |
| Media | Cloudinary | On-the-fly image transforms, signed uploads |
| External data | Google Places API | Ratings, reviews, hours sync |
| Hosting | Railway | Runs Postgres and Node in one place |

## What I'd do differently next time

- **Pick the DB schema more carefully up front.** The shop/artist/claim relationship grew organically. There are migrations in this repo I'm not proud of.
- **Add observability earlier.** I had to bolt on logging after a Stripe webhook silently failed. Next time logging goes in first.
- **Start with an admin panel, not a database GUI.** I spent too many evenings running raw SQL against prod to approve claims. The admin dashboard I built later took two days and would have saved twenty.

## Status

Live with organic traffic and paying users. I'm still working on it, mainly the claim flow, the premium tier and SEO.

## Running locally

```bash
git clone https://github.com/JamesxFarris/InkLinkTattooFinder.git
cd InkLinkTattooFinder
npm install
cp .env.example .env  # fill in Stripe, Resend, Cloudinary, Google Places, DB
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## License

All rights reserved. The code is public so you can read it. Please don't use it to copy the product.

---

Built by [James Farris](https://github.com/JamesxFarris) · [J2 Solutions](https://github.com/JamesxFarris)
