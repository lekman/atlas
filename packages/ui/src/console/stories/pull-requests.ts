// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
/** Invented pull requests for the stories, and a finder that knows them. */
import type { PullRequestCard, PullRequestLookup } from "@atlas/core";

import type { PullRequestFinder } from "../pull-request-cards";

const base: PullRequestCard = {
  repository: "halcyon-labs/yard-api",
  number: 12,
  url: "https://github.com/halcyon-labs/yard-api/pull/12",
  title: "Count the yard by hand once a night",
  state: "open",
  author: "yard-bot",
  reviewers: [
    { name: "night-shift", verdict: "approved" },
    { name: "yard-team", verdict: "requested" },
  ],
  checks: "success",
  failedChecks: [],
  fetchedAt: "2026-12-12T14:00:00.000Z",
};

/** An open pull request with passing checks and two reviewers. */
export const openCard = base;

/** A draft nobody reviews yet, its checks still running. */
export const draftCard: PullRequestCard = {
  ...base,
  number: 13,
  url: "https://github.com/halcyon-labs/yard-api/pull/13",
  title: "Draft: move the night count to the depot",
  state: "draft",
  reviewers: [],
  checks: "pending",
};

/** A merged pull request. */
export const mergedCard: PullRequestCard = {
  ...base,
  repository: "kestrel-freight/route-planner",
  number: 482,
  url: "https://github.com/kestrel-freight/route-planner/pull/482",
  title: "Plan the coastal route around the bridge works",
  state: "merged",
};

/** A closed pull request whose checks failed. */
export const closedCard: PullRequestCard = {
  ...base,
  repository: "larchwood-studio/gallery",
  number: 7,
  url: "https://github.com/larchwood-studio/gallery/pull/7",
  title: "Hang the winter collection",
  state: "closed",
  reviewers: [{ name: "curator", verdict: "changes requested" }],
  checks: "failure",
  failedChecks: ["Quality Gate", "Story tests"],
};

const known: Record<string, PullRequestLookup> = {
  "yard-api#12": { found: true, card: openCard },
  "route-planner#482": { found: true, card: mergedCard },
  "larchwood-studio/gallery#7": { found: true, card: closedCard },
  "website#3": { found: false, reason: "ambiguous" },
};

/** A finder that knows the invented pull requests, and nothing else. */
export const storyFinder: PullRequestFinder = async (reference) =>
  known[reference.trim().toLowerCase()] ?? { found: false, reason: "unknown" };
