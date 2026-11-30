import type { SVGProps } from "react";

import type { IconName } from "./icon-paths";
import { ICON_SPRITE_URL } from "./icon-sprite";

export type { IconName };

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  name: IconName;
  /** Accessible label. Without one the icon is decorative and hidden from assistive tech. */
  label?: string;
};

/**
 * Material icon rendered from the shared sprite (/icons.svg). Inherits the text colour.
 * Server-rendered — pass rendered icons into client components as props.
 */
export function Icon({ name, label, className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className ?? "size-5"}
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    >
      <use href={`${ICON_SPRITE_URL}#${name}`} />
    </svg>
  );
}
