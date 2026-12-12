/**
 * `GET /api/pull-requests?reference=owner/name#12`: the card for a pull
 * request reference in text Atlas shows, or why it stays plain text. The
 * server reads GitHub, so no page ever holds a token.
 */
import { PullRequestMentions } from "@atlas/core";

import { json, problem } from "./api-reply";
import type { PullRequestLookups } from "./pull-request-lookups";

/** The longest reference the route reads. */
const MOST_CHARACTERS = 200;

/** Answers one lookup; without lookups configured, every reference stays plain. */
export async function pullRequestRoute(
  lookups: PullRequestLookups | undefined,
  url: URL,
): Promise<Response> {
  const reference = url.searchParams.get("reference") ?? "";
  if (
    reference.length > MOST_CHARACTERS ||
    !PullRequestMentions.only(reference)
  )
    return problem(
      400,
      "reference must be one pull request reference: owner/name#12 or name#12",
    );
  if (!lookups) return json({ found: false, reason: "unreachable" });
  return json(await lookups.lookup(reference));
}
