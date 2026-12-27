"use client";

import { useState, useTransition } from "react";
import { resendVerification } from "@/app/dashboard/actions";

export function VerifyEmailBanner({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-100 dark:ring-amber-800">
      <p className="font-semibold">Confirm your email to go live</p>
      <p className="mt-1">
        Shops you add or claim are approved automatically once you open the link we sent to {email}.
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => startTransition(async () => setMessage((await resendVerification()).message))}
        className="mt-3 rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-50"
      >
        {isPending ? "Sending..." : "Resend the link"}
      </button>
      <p role="status" className="mt-2">{message}</p>
    </div>
  );
}
