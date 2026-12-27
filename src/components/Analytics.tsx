"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { GA_ID, GOOGLE_ADS_ID } from "@/lib/gtag";

/**
 * Loads analytics only for visitors the server says to count (see shouldTrack).
 * Asking from the browser keeps every page cacheable.
 */
export function Analytics() {
  const [track, setTrack] = useState(false);

  useEffect(() => {
    if (navigator.webdriver) return;
    fetch("/api/visitor", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setTrack(data.count === true))
      .catch(() => {});
  }, []);

  if (!track) return null;
  return (
    <>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}', {
  allow_enhanced_conversions: true,
  link_attribution: true
});${GOOGLE_ADS_ID ? `\ngtag('config', '${GOOGLE_ADS_ID}', { allow_enhanced_conversions: true });` : ""}`}
          </Script>
        </>
      )}
      <Script
        src="https://analytics.ahrefs.com/analytics.js"
        data-key="DDuYLpll8VzMdUzVsBDFyw"
        strategy="afterInteractive"
      />
    </>
  );
}
