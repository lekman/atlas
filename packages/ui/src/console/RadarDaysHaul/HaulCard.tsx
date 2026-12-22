import { type ReactNode, useId, useState } from "react";

import { HaulDetails } from "./haul-details";

/** What the HaulCard component draws. */
export interface HaulCardProps {
  /** The sums, which stay in view when the list is closed. */
  summary: ReactNode;
  /** The list and the notes under it, shown only when open. */
  children: ReactNode;
  /** Where the open or closed choice is kept; left out, the browser's storage, and null keeps nothing. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
}

/**
 * The Day's haul card with its list folded away. The heading and the sums
 * always show; one button at the right of the heading row opens and closes
 * the list, and the choice is kept in this browser. The list starts closed
 * so the card stays short beside the stand-up. The chevron turns, and the
 * turn stops for readers who ask for less motion.
 */
export function HaulCard({ summary, children, storage }: HaulCardProps) {
  const [open, setOpen] = useState(() => HaulDetails.read(storage));
  const listId = useId();
  const toggle = () => {
    setOpen(!open);
    HaulDetails.write(!open, storage);
  };
  return (
    <section className="console-radar-card" aria-labelledby="radar-haul">
      <div className="console-haul-head">
        <h2 id="radar-haul">Day's haul</h2>
        <button
          type="button"
          className="console-haul-toggle"
          aria-expanded={open}
          aria-controls={listId}
          onClick={toggle}
        >
          {open ? "Collapse details" : "Expand details"}
          <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12">
            <path
              d="M2.5 4.5 6 8l3.5-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </button>
      </div>
      {summary}
      <div id={listId} className="console-haul-details" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
