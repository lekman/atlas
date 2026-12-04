import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ScopePanel } from "./ScopePanel";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Scope Panel",
  tags: ["autodocs"],
  component: ScopePanel,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="missions">
      {(state) => (
        <div style={{ height: 420 }}>
          <ScopePanel state={state} />
          <p>Scope: {state.scope.scope ?? "every system"}</p>
        </div>
      )}
    </StoryConsole>
  ),
} satisfies Meta<typeof ScopePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each invented client with its tasks today; a pick narrows the console to it. */
export const Pick: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Kestrel Freight/ }),
    );
    await expect(await canvas.findByText("Scope: kestrel")).toBeVisible();
  },
};
