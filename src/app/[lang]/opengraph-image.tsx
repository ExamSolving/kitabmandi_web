import { locales } from "@/i18n/config";
import { ogImageAlt, ogImageSize, renderOgImage } from "@/lib/og-image";

export const alt = ogImageAlt;
export const size = ogImageSize;
export const contentType = "image/png";

/** Prerendered once per language at build time (the image itself is the same for both). */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function OpenGraphImage() {
  return renderOgImage();
}
