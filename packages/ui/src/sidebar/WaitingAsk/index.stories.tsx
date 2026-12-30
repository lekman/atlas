import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { SidebarStoryFrame } from "../stories/SidebarStoryFrame";
import { OPERATOR, waitingItems } from "../stories/waiting";
import { WaitingAsk } from ".";

const [firstItem, , questionItem] = waitingItems;
if (!firstItem || !questionItem) throw new Error("waitingItems lost an item");

const meta = {
  title: "Sidebar/Worklist/Waiting Ask",
  component: WaitingAsk,
  tags: ["autodocs"],
  args: {
    operator: OPERATOR,
    row: {
      item: firstItem,
      client: { name: "Kestrel Freight", colour: "var(--client-kestrel)" },
      onOpen: fn(),
    },
  },
  render: (args, { globals }) => (
    <SidebarStoryFrame globals={globals}>
      <section className="panel waiting">
        <ul>
          <WaitingAsk {...args} />
        </ul>
      </section>
    </SidebarStoryFrame>
  ),
} satisfies Meta<typeof WaitingAsk>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An ask that opens its task: the ask is a link, and nothing else is offered. */
export const Opens: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Approve the cut-over window for Saturday",
      }),
    );
    await expect(args.row.onOpen).toHaveBeenCalledOnce();
    await expect(
      canvas.queryByRole("button", { name: /Actions for/ }),
    ).not.toBeInTheDocument();
  },
};

/** Keep steps back from a dismiss, so one stray click never removes an ask. */
export const KeepAfterDismiss: Story = {
  name: "Keep After Dismiss",
  args: {
    row: {
      item: questionItem,
      client: { name: "Other", colour: "var(--client-other)" },
      onCopy: fn(),
      onDismiss: fn(),
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /Actions for/ }));
    await userEvent.click(
      await within(document.body).findByRole("menuitem", {
        name: /Dismiss as redundant/,
      }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Keep" }));
    await expect(args.row.onDismiss).not.toHaveBeenCalled();
    await expect(
      canvas.queryByRole("group", { name: "Dismiss this ask?" }),
    ).not.toBeInTheDocument();
  },
};
