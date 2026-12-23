import { type ReactNode, useId, useState } from "react";

import { FoldMemory } from "./fold-memory";

/** What the FoldCard component draws. */
export interface FoldCardProps {
  /** The card's heading. */
  title: string;
  /** Where this browser keeps whether the card is open. */
  memoryKey: string;
  /** What stays in view when the card is closed. */
  summary: ReactNode;
  /** The rest, shown only when open. */
  children: ReactNode;
  /** Where the open or closed choice is kept; left out, the browser's storage, and null keeps nothing. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
}

/**
 * A card with its details folded away, such as the Stand-up. The heading
 * and the summary always show; one button at the top right, on the
 * heading's line, opens and closes the rest, and the choice is kept in
 * this browser. It starts closed so the card stays short on a phone. The
 * chevron turns, and the turn stops for readers who ask for less motion.
 */
export function FoldCard({
  title,
  memoryKey,
  summary,
  children,
  storage,
}: FoldCardProps) {
  const [open, setOpen] = useState(() => FoldMemory.read(memoryKey, storage));
  const headingId = useId();
  const listId = useId();
  const toggle = () => {
    setOpen(!open);
    FoldMemory.write(memoryKey, !open, storage);
  };
  return (
    <section className="console-radar-card" aria-labelledby={headingId}>
      <div className="console-fold-head">
        <h2 id={headingId}>{title}</h2>
        <button
          type="button"
          className="console-fold-toggle"
          aria-expanded={open}
          aria-controls={listId}
          onClick={toggle}
        >
          {open ? "Collapse" : "Expand"}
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
      <div id={listId} className="console-fold-details" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
