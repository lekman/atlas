import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleList } from "./ConsoleList";
import { ShieldDetailSection } from "./ShieldDetailSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Shield Detail Section",
  tags: ["autodocs"],
  component: ShieldDetailSection,
  args: { ...fromConsole, shield: undefined as never },
  argTypes: { ...consoleArgTypes, shield: { control: false } },
  render: () => (
    <StoryConsole section="shields">
      {(state) =>
        state.shields.selected ? (
          <ShieldDetailSection state={state} shield={state.shields.selected} />
        ) : (
          <ConsoleList state={state} />
        )
      }
    </StoryConsole>
  ),
} satisfies Meta<typeof ShieldDetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A host picked from Shields, drawn with its latest figures. */
export const Host: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /mac-mini/ }),
    );
    await expect(await canvas.findByText(/mac-mini/)).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /Task database/ }),
    ).toBeNull();
  },
};
