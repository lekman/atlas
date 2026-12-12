/**
 * What Atlas shows about one pull request when a reference to it is
 * hovered: the answer the server's `GET /api/pull-requests` route gives,
 * which the console reads through the dashboard host's `pull_request`
 * tool. Login names and titles come from GitHub; nothing here holds a
 * token.
 */
import { z } from "zod/v4";

import { pullRequestStates } from "../model";

/** Where its checks stand, from the head commit's combined state. */
export const pullRequestChecks = [
  "success",
  "failure",
  "pending",
  "none",
] as const;

/** What a reviewer has done: asked to review, or reviewed with a verdict. */
export const reviewerVerdicts = [
  "requested",
  "approved",
  "changes requested",
  "commented",
  "dismissed",
] as const;

/** One person or team asked to review, or who reviewed. */
export const PullRequestReviewer = z.object({
  name: z.string().min(1).max(100),
  verdict: z.enum(reviewerVerdicts),
});
/** One reviewer, as the card shows them. */
export type PullRequestReviewer = z.infer<typeof PullRequestReviewer>;

/** The card's facts about one pull request. */
export const PullRequestCard = z.object({
  /** `owner/name`, as GitHub spells it. */
  repository: z.string().regex(/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/),
  number: z.number().int().positive(),
  url: z.string().startsWith("https://github.com/"),
  title: z.string().max(500),
  state: z.enum(pullRequestStates),
  author: z.string().max(100).nullable(),
  reviewers: z.array(PullRequestReviewer).max(50),
  checks: z.enum(pullRequestChecks),
  /** The names of the checks that failed, at most 20. */
  failedChecks: z.array(z.string().max(200)).max(20),
  fetchedAt: z.iso.datetime(),
});
/** The card's facts about one pull request. */
export type PullRequestCard = z.infer<typeof PullRequestCard>;

/** Why a reference stays plain text. */
export const pullRequestMisses = [
  "unknown",
  "ambiguous",
  "not a pull request",
  "unreachable",
] as const;

/** The answer for one reference: its card, or why there is none. */
export const PullRequestLookup = z.discriminatedUnion("found", [
  z.object({ found: z.literal(true), card: PullRequestCard }),
  z.object({ found: z.literal(false), reason: z.enum(pullRequestMisses) }),
]);
/** The answer for one reference: its card, or why there is none. */
export type PullRequestLookup = z.infer<typeof PullRequestLookup>;
