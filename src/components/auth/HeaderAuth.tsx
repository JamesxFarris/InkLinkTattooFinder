"use client";

import { useSession } from "next-auth/react";
import Link from "@/components/Link";
import { UserMenu } from "./UserMenu";

/** Reads the login in the browser, so the header doesn't stop pages being cached. */
export function HeaderAuth() {
  const { data: session } = useSession();
  if (session) return <UserMenu />;
  return (
    <Link
      href="/login"
      className="hidden whitespace-nowrap rounded-full border border-stone-300 px-4 py-1.5 text-sm font-medium text-stone-700 transition-all hover:border-teal-500 hover:text-teal-700 lg:inline-flex dark:border-stone-600 dark:text-stone-300 dark:hover:border-teal-400 dark:hover:text-teal-400"
    >
      Sign In
    </Link>
  );
}
