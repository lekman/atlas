/**
 * A busier day for the console's picture in the README: tasks from all four
 * invented clients, and one open story in the shape of the work breakdown,
 * with its acceptance criteria, its tests and three pull requests. Every
 * name here is made up; see .claude/rules/client-content.md.
 */
import type { ToolHandler } from "@atlas/runtime";

import type { SidebarConfig } from "../../config";
import { STORY_NOW, storyConfig } from "./story-runtime";

/** A time `minutes` before the stories' time, ISO 8601. */
const ago = (minutes: number) =>
  new Date(STORY_NOW.getTime() - minutes * 60000).toISOString();

/** The story's title, as the list and its heading show it. */
export const BACKLOG_STORY =
  "[Story] S-14 Swap a shift without the lab manager";

/** The four invented clients. */
export const backlogConfig: SidebarConfig = {
  ...storyConfig,
  clients: [
    ...storyConfig.clients,
    { key: "larchwood", name: "Larchwood Studio", slot: 3 },
  ],
};

const today = { band: "today", day: "2026-10-19" };

const items = [
  {
    ref: "db:3",
    title: BACKLOG_STORY,
    customer: "halcyon",
    ...today,
    state: "review",
    key: "HL-214",
    quadrant: "Q1-do-now",
    value: "high",
    effort: "M",
    claimedBy: "Lab Notes",
    details: "Halcyon/Swap a shift.md",
    detailsAt: ago(45),
  },
  {
    ref: "db:1",
    title: "Move the depot alerts to the new queue",
    customer: "kestrel",
    ...today,
    state: "doing",
    key: "KF-12",
    quadrant: "Q1-do-now",
    value: "high",
    effort: "S",
  },
  {
    ref: "db:23",
    title: "Export the ledger for the quarterly audit",
    customer: "meridian",
    ...today,
    quadrant: "Q2-schedule",
    value: "medium",
    effort: "S",
  },
  {
    ref: "db:24",
    title: "Choose the type for the gallery's new signs",
    customer: "larchwood",
    ...today,
    quadrant: "Q2-schedule",
    value: "medium",
    effort: "XS",
  },
  {
    ref: "db:2",
    title: "Renew the yard lease",
    customer: "kestrel",
    ...today,
    value: "low",
    effort: "XS",
  },
];

const page = `---
status: in review
tracker: HL-214
---
# Swap a shift without the lab manager

E-2 Lab scheduling › F-5 Rota builder › **S-14**

As a lab technician, I want to swap a shift with a colleague in the rota, so that the lab manager no longer approves each swap by email.

## Acceptance Criteria

- **AC-1** Given two technicians with the same training, when one offers a shift and the other accepts it, then the rota shows the swap at once.
  - Test: unit test, \`rota-swap.spec.ts\`
- **AC-2** Given a technician without the training for the instrument, when they accept the shift, then the swap is refused and names the missing training.
  - Test: story test, Swap Refused
- **AC-3** Given a swap less than a day before the shift, when it is accepted, then the lab manager gets a message.
  - Test: a check by a person on the test site
`;

const pull = (
  number: number,
  title: string,
  state: "merged" | "open" | "draft",
  extra: Record<string, unknown>,
) => ({
  repo: "halcyon-labs/rota",
  number,
  title,
  url: `https://example.com/halcyon-labs/rota/pull/${number}`,
  state,
  ...extra,
});

/** The tools that answer for this day, in place of the usual ones. */
export const backlogTools: Record<string, ToolHandler> = {
  "host:dashboard/worklist": () => ({
    structuredContent: { syncedAt: ago(1), items },
  }),
  "host:dashboard/details_read": () => ({
    structuredContent: {
      path: "Halcyon/Swap a shift.md",
      modifiedAt: ago(45),
      md: page,
    },
  }),
  "host:dashboard/task_prs": () => ({
    structuredContent: {
      linked: true,
      fetchedAt: ago(0),
      prs: [
        pull(41, "Swap a shift between two technicians", "merged", {
          mergedAt: ago(1500),
          checks: "success",
          review: "approved",
        }),
        pull(44, "Refuse a swap without the training", "open", {
          checks: "success",
          review: "review_required",
        }),
        pull(46, "Tell the lab manager about a late swap", "draft", {
          checks: "pending",
        }),
      ],
    },
  }),
};
