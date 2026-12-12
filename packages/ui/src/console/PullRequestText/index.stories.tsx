import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { PullRequestCards } from "../pull-request-cards";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinder } from "../stories/pull-requests";
import { PullRequestText } from ".";

const meta = {
  title: "Components/Console/Pull Request Text",
  tags: ["autodocs"],
  component: PullRequestText,
  args: {
    text: "Merge yard-api#12 after route-planner#482, and check website#3 and depot#9.",
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <PullRequestCards.Provider value={storyFinder}>
        <p>
          <PullRequestText {...args} />
        </p>
      </PullRequestCards.Provider>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof PullRequestText>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A To do item that names four references: the two the finder knows become
 * links, and the one two owners hold and the one nobody has stay plain.
 */
export const Mixed: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      await page.findByRole("link", { name: "yard-api#12" }),
    ).toBeVisible();
    await expect(
      await page.findByRole("link", { name: "route-planner#482" }),
    ).toBeVisible();
    await expect(page.getAllByRole("link")).toHaveLength(2);
    await expect(canvasElement).toHaveTextContent("website#3 and depot#9.");
  },
};

/** Without a finder, as on a page that cannot ask, every reference stays plain text. */
export const WithoutFinder: Story = {
  name: "Without Finder",
  render: (args) => (
    <ConsoleComponentFrame>
      <p>
        <PullRequestText {...args} />
      </p>
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("link")).toBeNull();
  },
};
