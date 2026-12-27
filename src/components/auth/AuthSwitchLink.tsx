"use client";

import { useSearchParams } from "next/navigation";
import Link from "@/components/Link";
import { safeCallbackUrl } from "@/lib/utils";

/** Link between sign-in and sign-up that remembers where the visitor was headed. */
export function AuthSwitchLink({ href, children }: { href: string; children: React.ReactNode }) {
  const callbackUrl = useSearchParams().get("callbackUrl");
  const target = callbackUrl
    ? `${href}?callbackUrl=${encodeURIComponent(safeCallbackUrl(callbackUrl))}`
    : href;
  return (
    <Link href={target} className="text-teal-700 hover:underline">
      {children}
    </Link>
  );
}
