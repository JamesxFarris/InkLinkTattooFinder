import Image from "next/image";
import Link from "@/components/Link";
import type { CityWithCount } from "@/types";

const ART = ["traditional", "neo-traditional", "japanese", "new-school", "flash-tattoos", "biomechanical"];

/** Dark flash-sheet tile: city name over a chalk-line version of the flash art */
export function CityImageCard({ city, index }: { city: CityWithCount; index: number }) {
  return (
    <Link
      href={`/tattoo-shops/${city.state.slug}/${city.slug}`}
      className="group relative isolate flex h-32 flex-col justify-end overflow-hidden rounded-2xl bg-stone-900 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--card-shadow-hover)] sm:h-40 sm:p-5"
    >
      <Image
        src={`/style-art/${ART[index % ART.length]}.webp`}
        alt=""
        width={192}
        height={192}
        unoptimized
        className="absolute -right-6 -top-6 -z-10 h-32 w-32 opacity-40 mix-blend-screen [filter:grayscale(1)_invert(1)_brightness(.85)_contrast(1.6)] transition-opacity duration-300 group-hover:opacity-60 sm:h-44 sm:w-44"
      />
      <h3 className="font-display text-lg font-bold leading-tight text-[#F3E3C8] sm:text-2xl">{city.name}</h3>
      <p className="mt-1 text-xs text-stone-300 sm:text-sm">
        {city.state.abbreviation} &middot; {city._count.listings} {city._count.listings === 1 ? "shop" : "shops"}
      </p>
    </Link>
  );
}
