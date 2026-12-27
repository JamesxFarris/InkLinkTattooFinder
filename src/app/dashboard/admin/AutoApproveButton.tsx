"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { autoApprovePending } from "./actions";

export function AutoApproveButton() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mb-6 rounded-xl border border-stone-200 bg-white p-4 text-sm dark:border-stone-700 dark:bg-stone-900">
      <p className="text-stone-600 dark:text-stone-400">
        New listings and claims are approved automatically once the owner confirms their email.
        Only possible spam, duplicates and disputed claims wait here.
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const { approved, held } = await autoApprovePending();
            setMessage(`${approved} approved, ${held} still waiting.`);
            router.refresh();
          })
        }
        className="mt-3 rounded-lg bg-teal-700 px-4 py-2 font-medium text-white transition hover:bg-teal-800 disabled:opacity-50"
      >
        {isPending ? "Checking..." : "Check everything waiting now"}
      </button>
      <span role="status" className="ml-3 text-stone-600 dark:text-stone-400">{message}</span>
    </div>
  );
}
