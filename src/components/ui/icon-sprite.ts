import { iconPaths } from "./icon-paths";

/** FNV-1a hash of the icon set, so the sprite URL changes whenever an icon is added or edited. */
function hash(input: string): string {
  let value = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  return (value >>> 0).toString(36);
}

/** Versioned URL of the sprite served by src/app/icons.svg/route.ts. */
export const ICON_SPRITE_URL = `/icons.svg?v=${hash(JSON.stringify(iconPaths))}`;

/** One <symbol> per icon. Paths carry no fill, so each <use> inherits currentColor. */
export function renderIconSprite(): string {
  const symbols = Object.entries(iconPaths)
    .map(([name, path]) => `<symbol id="${name}" viewBox="0 0 24 24"><path d="${path}"/></symbol>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`;
}
