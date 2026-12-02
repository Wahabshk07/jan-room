import type { HTMLAttributes } from "react";

export function Separator({ className = "", orientation = "horizontal", decorative = true, ...props }: HTMLAttributes<HTMLDivElement> & { orientation?: "horizontal" | "vertical"; decorative?: boolean }) {
  return <div role={decorative ? "none" : "separator"} aria-orientation={decorative ? undefined : orientation} className={`shrink-0 bg-border ${orientation === "horizontal" ? "h-px w-full" : "h-full w-px"} ${className}`} {...props} />;
}
