import type { PullRequestCard } from "@atlas/core";
import { type MouseEvent, useEffect, useId, useRef, useState } from "react";

import { PullRequestWords } from "../pull-request-words";

/** What a pull request link shows. */
export interface PullRequestLinkProps {
  /** The reference as the text wrote it, which stays the link's words. */
  text: string;
  /** The pull request it names, as the server read it from GitHub. */
  card: PullRequestCard;
}

/**
 * A pull request reference in text, as a link with a dashed underline. A
 * hover or keyboard focus shows a card with the pull request's state, its
 * title, who opened it, who reviews it and how its checks stand; Escape
 * hides it. On a touch screen the first tap shows the card and the second
 * opens the pull request, since a touch has no hover. A click opens it on
 * GitHub in a new tab. The card is a description of the link, so it holds
 * nothing to press and a screen reader reads it with the link.
 */
export function PullRequestLink({ text, card }: PullRequestLinkProps) {
  const [open, setOpen] = useState(false);
  // Set when a touch starts on a closed card, so its tap shows the card
  // even if the browser focuses the link, and opens the card, before the click.
  const firstTap = useRef(false);
  const id = useId();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (firstTap.current) {
      event.preventDefault();
      setOpen(true);
    }
    firstTap.current = false;
  };
  // Escape hides a card the pointer opened too, wherever the focus is.
  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open]);
  return (
    <span
      className="console-pull-request"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setOpen(false);
      }}
    >
      <a
        className="console-pull-request-link"
        href={card.url}
        target="_blank"
        rel="noreferrer noopener"
        aria-describedby={open ? id : undefined}
        onPointerDown={(event) => {
          firstTap.current = event.pointerType === "touch" && !open;
        }}
        onClick={onClick}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {text}
      </a>
      {open ? <PullRequestCardView id={id} card={card} /> : null}
    </span>
  );
}

/** The card itself: one line each, in the order a reader asks. */
function PullRequestCardView({
  id,
  card,
}: {
  id: string;
  card: PullRequestCard;
}) {
  return (
    <span className="console-pull-request-card" role="tooltip" id={id}>
      <span className="console-pull-request-head">
        <span className="console-badge" data-pull-request-state={card.state}>
          {PullRequestWords.state(card)}
        </span>
        <span className="console-pull-request-where">
          {PullRequestWords.reference(card)}
        </span>
      </span>
      <span className="console-pull-request-title">{card.title}</span>
      <span>{PullRequestWords.author(card)}</span>
      <span>{PullRequestWords.reviewers(card)}</span>
      <span data-checks={card.checks}>{PullRequestWords.checks(card)}</span>
    </span>
  );
}
