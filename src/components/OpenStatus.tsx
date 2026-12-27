"use client";

import { useSyncExternalStore } from "react";
import { isOpenNow } from "@/lib/hours";

const noop = () => () => {};

/**
 * "Open Now" / "Closed" pill. Worked out in the browser, because pages are
 * cached for up to an hour and a server-rendered status would go stale.
 */
export function OpenStatus({
  hours,
  state,
  className = "",
  openClass,
  closedClass,
}: {
  hours: Record<string, string> | null;
  state: string;
  className?: string;
  openClass: string;
  closedClass: string;
}) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted || !hours) return null;
  const status = isOpenNow(hours, state);
  if (!status.label) return null;
  return <span className={`${className} ${status.open ? openClass : closedClass}`}>{status.label}</span>;
}
