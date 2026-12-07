import type { Meta, StoryObj } from "@storybook/react-vite";

import { STORY_NOW } from "../../sidebar/stories/examples";
import { pullsDoc } from "../../sidebar/stories/pulls";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { DetailPulls } from "./DetailPulls.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Pull Requests",
  tags: ["autodocs"],
  component: DetailPulls,
  args: { pulls: pullsDoc, now: STORY_NOW },
  render: (args) => (
    <ConsoleComponentFrame width={340}>
      <DetailPulls {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof DetailPulls>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each pull request with its review and checks, at the right-hand column's width. */
export const Listed: Story = {};

/** Still looking: a shimmer in place of the rows. */
export const Looking: Story = {
  args: { pulls: null, pullsLoading: true },
};

/** None found. */
export const NoneFound: Story = {
  name: "None Found",
  args: { pulls: null },
};
