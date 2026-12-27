import Link from "@/components/Link";
import { auth } from "@/lib/auth";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd, breadcrumbJsonLd, webPageJsonLd } from "@/components/JsonLd";
import { getAllStates } from "@/lib/queries";
import { SubmissionForm } from "./SubmissionForm";
import type { Metadata } from "next";
import { fullMeta } from "@/lib/seo";

export const metadata: Metadata = fullMeta({
  title: "List Your Tattoo Shop",
  description:
    "Submit your tattoo shop to be listed on InkLink Tattoo Finder. Free, and live as soon as you confirm your email.",
  url: "/list-your-shop",
});

type StateOption = { id: number; name: string };

export default async function ListYourShopPage() {
  const session = await auth();
  if (!session) return <SignedOutIntro />;

  let states: StateOption[] = [];
  try {
    const allStates = await getAllStates();
    states = allStates.map((s) => ({ id: s.id, name: s.name }));
  } catch {
    // DB unavailable
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd
        data={breadcrumbJsonLd([{ label: "List Your Shop" }])}
      />
      <JsonLd
        data={webPageJsonLd({
          name: "List Your Shop",
          description:
            "Submit your tattoo shop to be listed on InkLink Tattoo Finder.",
          url: "/list-your-shop",
        })}
      />
      <Breadcrumbs items={[{ label: "List Your Shop" }]} />

      <h1 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
        List Your Shop
      </h1>
      <p className="mt-2 text-stone-600 dark:text-stone-400">
        Tell us about your shop. Most listings go live automatically once your
        email is confirmed.
      </p>

      <div className="mt-8 rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-900">
        <SubmissionForm states={states} />
      </div>
    </div>
  );
}

function SignedOutIntro() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "List Your Shop" }]} />

      <h1 className="font-display text-3xl font-bold text-stone-900 sm:text-4xl">
        Put your shop on InkLink, free
      </h1>
      <p className="mt-3 text-lg text-stone-600">
        InkLink is a directory of tattoo shops across the US. Your page shows
        people your work and gives them a direct way to call, message, or visit you.
      </p>

      <ul className="mt-6 space-y-3 text-stone-700">
        {[
          "Up to 12 photos of your work",
          "Your hours, phone, website, Instagram and Facebook",
          "Your styles, artists, rates and walk-in policy",
          "Views and contact taps on your dashboard",
        ].map((item) => (
          <li key={item} className="flex gap-3">
            <span className="font-bold text-teal-700" aria-hidden="true">&#10003;</span>
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-900">Already listed?</h2>
          <p className="mt-1 text-sm text-stone-600">
            Many shops are. Look yours up first, then claim the page to edit it.
          </p>
          <form action="/search" className="mt-4 flex gap-2">
            <input
              name="q"
              required
              aria-label="Shop name"
              placeholder="Shop name"
              className="w-full min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-base"
            />
            <button className="shrink-0 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
              Find it
            </button>
          </form>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-900">New to InkLink?</h2>
          <p className="mt-1 text-sm text-stone-600">
            Create an account and add your shop. No card needed. It goes live once
            you confirm your email.
          </p>
          <Link
            href="/register?callbackUrl=/list-your-shop"
            className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Add your shop
          </Link>
        </div>
      </div>

      <p className="mt-6 text-sm text-stone-600">
        Have an account?{" "}
        <Link href="/login?callbackUrl=/list-your-shop" className="font-medium text-teal-700 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
