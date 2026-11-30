import { renderIconSprite } from "@/components/ui/icon-sprite";

/**
 * SVG sprite of every icon on the site, prerendered at build time.
 * Icons reference it with <use>, so path data is downloaded once and cached
 * instead of being repeated in every page's HTML and RSC payload.
 */
export function GET() {
  return new Response(renderIconSprite(), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // The URL is versioned by a hash of the icon set (see ICON_SPRITE_URL).
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
