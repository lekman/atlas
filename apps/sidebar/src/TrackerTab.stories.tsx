import { githubPage, readJira, type SidebarView } from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { STORY_NOW } from "./console/stories/story-runtime";
import { SidebarStory, trackerConfig } from "./stories/SidebarStory";
import { TrackerTab } from "./TrackerTab";

const hoursAgo = (h: number) =>
  new Date(STORY_NOW.getTime() - h * 3600000).toISOString();

const jira = readJira({
  ok: true,
  syncedAt: hoursAgo(0.25),
  items: [
    {
      key: "HAL-214",
      summary: "Consent screen fails for returning users",
      url: "https://example.atlassian.net/browse/HAL-214",
      status: "In Progress",
      category: "indeterminate",
      type: "Bug",
      priority: "High",
      updated: hoursAgo(3),
    },
  ],
});

const repo = { owner: "meridian-bank", name: "ledger" };
const github = githubPage(
  {
    totalCount: 1,
    pageInfo: { hasNextPage: false },
    issues: [
      {
        number: 412,
        title: "Statement export drops the last row",
        labels: [{ name: "bug" }],
        assignees: [{ login: "alex-a" }],
        updated_at: hoursAgo(1),
      },
    ],
  },
  repo,
);

/** The tracker tab for client `id`, with the stories' Jira and GitHub lists. */
const tab = (id: string, label: string) => ({
  render: (_args: unknown, { globals }: { globals: { lighting?: string } }) => (
    <SidebarStory config={trackerConfig} night={globals.lighting === "night"}>
      {(s) => {
        const view: SidebarView & { label: string } = {
          id,
          client: id,
          labels: [label, label],
          label,
        };
        return (
          <TrackerTab
            s={{
              ...s,
              jira,
              github: { ...s.github, data: github, me: "alex-a" },
            }}
            view={view}
            release={null}
          />
        );
      }}
    </SidebarStory>
  ),
});

const meta = {
  title: "Sidebar/App/Tracker Tab",
  component: TrackerTab,
  tags: ["autodocs"],
  ...tab("halcyon", "Halcyon Labs"),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** Halcyon Labs' Jira issues, from the Mac's sync. */
export const Jira: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Consent screen fails for returning users"),
    ).toBeInTheDocument();
  },
};

/** Meridian Bank's GitHub issues. */
export const GitHub: Story = {
  ...tab("meridian", "Meridian Bank"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Statement export drops the last row"),
    ).toBeInTheDocument();
  },
};

/** A client with no tracker the sidebar reads: its panel waits. */
export const Unread: Story = {
  ...tab("other", "Other"),
};
