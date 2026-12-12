import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  closedCard,
  draftCard,
  mergedCard,
  openCard,
} from "../stories/pull-requests";
import { PullRequestLink } from ".";

const meta = {
  title: "Components/Console/Pull Request Link",
  tags: ["autodocs"],
  component: PullRequestLink,
  args: { text: "yard-api#12", card: openCard },
  render: (args) => (
    <ConsoleComponentFrame>
      <p style={{ minHeight: 200 }}>
        Review <PullRequestLink {...args} /> before the night count.
      </p>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof PullRequestLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Focus shows the card under the link and Escape hides it: the keyboard's way to the hover card. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const link = page.getByRole("link", { name: "yard-api#12" });
    await expect(link).toHaveAttribute(
      "href",
      "https://github.com/halcyon-labs/yard-api/pull/12",
    );
    await userEvent.tab();
    const card = page.getByRole("tooltip");
    await expect(card).toHaveTextContent("Open");
    await expect(card).toHaveTextContent(
      "Reviewers: night-shift (approved), yard-team (requested)",
    );
    await expect(link).toHaveAccessibleDescription(/Count the yard by hand/);
    await userEvent.keyboard("{Escape}");
    await expect(page.queryByRole("tooltip")).toBeNull();
  },
};

/** A draft with no reviewers and its checks still running. */
export const Draft: Story = {
  args: { text: "yard-api#13", card: draftCard },
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    const card = within(canvasElement).getByRole("tooltip");
    await expect(card).toHaveTextContent("Draft");
    await expect(card).toHaveTextContent("No reviewers yet");
    await expect(card).toHaveTextContent("Checks running");
  },
};

/** A merged pull request, shown on hover; Escape hides it with the focus anywhere. */
export const Merged: Story = {
  args: { text: "route-planner#482", card: mergedCard },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.hover(page.getByRole("link"));
    await expect(page.getByRole("tooltip")).toHaveTextContent("Merged");
    await userEvent.keyboard("{Escape}");
    await expect(page.queryByRole("tooltip")).toBeNull();
  },
};

/** A closed pull request whose checks failed names each failed check. */
export const ClosedWithFailedChecks: Story = {
  name: "Closed With Failed Checks",
  args: { text: "larchwood-studio/gallery#7", card: closedCard },
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    const card = within(canvasElement).getByRole("tooltip");
    await expect(card).toHaveTextContent("Closed");
    await expect(card).toHaveTextContent(
      "Checks failed: Quality Gate, Story tests",
    );
  },
};

/** On a touch screen the first tap shows the card and does not leave the page. */
export const FirstTap: Story = {
  name: "First Tap",
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const link = page.getByRole("link", { name: "yard-api#12" });
    await userEvent.pointer({ keys: "[TouchA]", target: link });
    await expect(page.getByRole("tooltip")).toHaveTextContent("Open");
  },
};
