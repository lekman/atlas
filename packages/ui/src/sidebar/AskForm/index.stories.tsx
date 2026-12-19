// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { AskForm } from ".";
import { SidebarStoryFrame } from "../stories/SidebarStoryFrame";
import { plainAsk, supportAsk } from "../stories/asks";
import { askOptions, YES_NO_OPTIONS } from "../waiting/model";

const meta = {
  title: "Sidebar/Details/Answer an Ask",
  component: AskForm,
  tags: ["autodocs"],
  args: {
    ask: supportAsk.ask!,
    from: "Halcyon",
    options: askOptions(supportAsk),
    onSend: fn(),
  },
  render: (args, { globals }) => (
    <SidebarStoryFrame globals={globals}>
      <div style={{ padding: "0 16px" }}>
        <AskForm {...args} />
      </div>
    </SidebarStoryFrame>
  ),
} satisfies Meta<typeof AskForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The asker's options, recommended first, then Other. Choosing one sends it with an optional note. */
export const WithOptions: Story = {
  name: "With Options",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole("button", { name: "Send to Halcyon" });
    await expect(send).toBeDisabled();
    await userEvent.click(
      canvas.getByRole("radio", {
        name: /Hold until the pilot sends \(Recommended\)/,
      }),
    );
    await userEvent.type(canvas.getByRole("textbox"), "Revisit in December");
    await userEvent.click(send);
    await expect(args.onSend).toHaveBeenCalledWith({
      choice: "Hold until the pilot sends",
      text: "Revisit in December",
    });
  },
};

/** Other: the answer in your own words. */
export const Other: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /Other/ }));
    const send = canvas.getByRole("button", { name: "Send to Halcyon" });
    await expect(send).toBeDisabled();
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Your answer" }),
      "They use TOPdesk, with a REST API",
    );
    await userEvent.click(send);
    await expect(args.onSend).toHaveBeenCalledWith({
      text: "They use TOPdesk, with a REST API",
    });
  },
};

/** An ask without options takes a written answer only. */
export const NoOptions: Story = {
  name: "No Options",
  args: { ask: plainAsk.ask!, from: "Commander", options: [] },
};

/** After sending: what Commander did with it. */
export const Sent: Story = {
  args: {
    status: { tone: "warn", text: "Sent; Commander hands it to Halcyon." },
  },
};

/** The dark theme, which the accessibility check also runs on. */
export const Dark: Story = {
  globals: { lighting: "night" },
  args: { status: { tone: "ok", text: "Halcyon has your answer." } },
};

/**
 * A closed question without options of its own: yes or no, once or for all
 * future requests, then Other. "For all future requests" is sent as always.
 */
export const YesOrNo: Story = {
  name: "Yes or No",
  args: {
    ask: "Restart the Dashboard waiter?",
    from: "Commander",
    options: [...YES_NO_OPTIONS],
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("radio", { name: /Yes, and for all future requests/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Send to Commander" }),
    );
    await expect(args.onSend).toHaveBeenCalledWith({
      choice: "Yes, and for all future requests",
      always: true,
    });
  },
};

/** After answering: when, and what was chosen, above the choices to answer again. */
export const Answered: Story = {
  args: {
    ask: "Restart the Dashboard waiter?",
    from: "Commander",
    options: [...YES_NO_OPTIONS],
    sent: {
      at: "2026-03-12T09:56:33",
      answer: { choice: "Yes, and for all future requests", always: true },
    },
    status: { tone: "warn", text: "Received; waiting for Commander" },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/You answered Thu 12 Mar 09:56/),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Send again to Commander" }),
    ).toBeInTheDocument();
  },
};

/** A go-ahead from a task, with its summary and the latest state to judge it by. */
export const WithContext: Story = {
  name: "With Context",
  args: {
    ask: "Your go to import the three tickets",
    from: "Commander",
    options: [...YES_NO_OPTIONS],
    context: {
      detail:
        "Three backlog tickets are ready to import into the new tracker. The import is one-way; the old tickets are archived afterwards.",
      reason: "Import dry run passed on staging at 11:32.",
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(/Import dry run passed/),
    ).toBeVisible();
  },
};

/** Copy a reference to discuss the ask, or dismiss it as redundant after a second click. */
export const CopyAndDismiss: Story = {
  name: "Copy and Dismiss",
  args: { onCopy: fn(async () => true), onDismiss: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Copy reference" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: "Dismiss as redundant" }),
    );
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await userEvent.click(
      canvas.getByRole("button", { name: "Dismiss for good" }),
    );
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};
