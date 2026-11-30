import { Fragment, type ReactNode } from "react";

/**
 * Fills {name} placeholders in dictionary text with elements, so translations can put links
 * wherever their grammar needs them: renderTemplate("Email us at {email}.", { email: <a …/> }).
 * Placeholders without a matching slot are left as written.
 */
export function renderTemplate(template: string, slots: Record<string, ReactNode>): ReactNode[] {
  return template
    .split(/(\{\w+\})/g)
    .filter((part) => part !== "")
    .map((part, index) => {
      const name = /^\{(\w+)\}$/.exec(part)?.[1];
      return <Fragment key={index}>{name !== undefined && name in slots ? slots[name] : part}</Fragment>;
    });
}
