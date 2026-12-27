import Image from "next/image";

// Hand-drawn flash artwork in public/style-art, one file per style slug
const ART = new Set([
  "traditional",
  "neo-traditional",
  "realism",
  "japanese",
  "blackwork",
  "watercolor",
  "fine-line",
  "tribal",
  "geometric",
  "minimalist",
  "dotwork",
  "chicano",
  "illustrative",
  "script-lettering",
  "trash-polka",
  "new-school",
  "surrealism",
  "cover-up",
  "portrait",
  "biomechanical",
  "flash-tattoos",
  "tattoo-removal",
  "piercing-studio",
]);

export function CategoryIcon({
  slug,
  className = "h-20 w-20",
}: {
  slug: string;
  className?: string;
}) {
  // The style name is always shown next to the artwork, so it needs no alt text
  return (
    <Image
      src={`/style-art/${ART.has(slug) ? slug : "default"}.webp`}
      alt=""
      width={192}
      height={192}
      unoptimized
      className={`shrink-0 rounded-xl ${className}`}
    />
  );
}
