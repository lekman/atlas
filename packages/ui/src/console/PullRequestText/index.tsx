import { type PullRequestLookup, PullRequestMentions } from "@atlas/core";
import { Fragment, useContext, useEffect, useState } from "react";

import {
  PullRequestCards,
  type PullRequestFinder,
} from "../pull-request-cards";
import { PullRequestLink } from "../PullRequestLink";

/** What a piece of text with pull request references shows. */
export interface PullRequestTextProps {
  /** The text, as an agent or a person wrote it. */
  text: string;
}

/**
 * Plain text in which each pull request reference the page's finder can
 * name becomes a link with a card. A reference stays plain text while it
 * is looked up, when no repository or more than one has it, and when the
 * page has no finder, so nothing links to the wrong place.
 */
export function PullRequestText({ text }: PullRequestTextProps) {
  const parts = PullRequestMentions.split(text);
  if (parts.length === 1 && typeof parts[0] === "string") return text;
  return parts.map((part, i) =>
    typeof part === "string" ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one text keep their order
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <PullRequestReference key={`${i}:${part.text}`} text={part.text} />
    ),
  );
}

/** What a single reference shows. */
export interface PullRequestReferenceProps {
  /** The reference as written. */
  text: string;
}

/** One reference: a link with its card once the finder names it, plain text until then. */
export function PullRequestReference({ text }: PullRequestReferenceProps) {
  const find = useContext(PullRequestCards);
  const [answer, setAnswer] = useState<{
    text: string;
    find: PullRequestFinder;
    lookup: PullRequestLookup;
  } | null>(null);
  useEffect(() => {
    if (!find) return;
    let current = true;
    void find(text).then((lookup) => {
      if (current) setAnswer({ text, find, lookup });
    });
    return () => {
      current = false;
    };
  }, [find, text]);
  // An answer for another reference or another finder is never shown.
  const lookup =
    answer && answer.text === text && answer.find === find
      ? answer.lookup
      : null;
  return lookup?.found ? (
    <PullRequestLink text={text} card={lookup.card} />
  ) : (
    text
  );
}
