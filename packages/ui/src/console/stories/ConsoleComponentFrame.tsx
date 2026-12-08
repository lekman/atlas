/** A console part shown alone, in the console's look, at a given width. */
import type { ReactNode } from "react";

import type { ConsoleLayout } from "../layout";

import "../console.css";
import "../fonts";

export function ConsoleComponentFrame({
  width = 402,
  layout,
  children,
}: {
  width?: number;
  /** The console layout to draw as, where a part looks different on a full page. */
  layout?: ConsoleLayout;
  children: ReactNode;
}) {
  return (
    <div
      className="atlas-console"
      data-layout={layout}
      style={{ width, height: "auto", padding: 16, transform: "translateZ(0)" }}
    >
      {children}
    </div>
  );
}
