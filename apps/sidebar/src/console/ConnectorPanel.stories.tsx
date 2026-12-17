import "@atlas/ui/console/fonts";

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";

import { ConnectorClient, Connectors } from "./connector-client";
import { ConnectorPanel } from "./ConnectorPanel";

/** A client over an invented server that keeps in memory whether monday.com is connected. */
function inventedClient() {
  let connected = false;
  return new ConnectorClient((async (_url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      connected = true;
      return Response.json({ connected, account: "Robin" });
    }
    if (init?.method === "DELETE") connected = false;
    const fields = [{ name: "token", label: "API token", secret: true }];
    return Response.json([
      { id: "monday", name: "monday.com", fields, connected },
    ]);
  }) as typeof fetch);
}

const meta = {
  title: "Components/Console App/Connector Panel",
  tags: ["autodocs"],
  component: ConnectorPanel,
  render: () => {
    const [client] = useState(inventedClient);
    return (
      <div className="atlas-console" style={{ width: 402, padding: 16 }}>
        <Connectors.Provider value={client}>
          <ConnectorPanel />
        </Connectors.Provider>
      </div>
    );
  },
} satisfies Meta<typeof ConnectorPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Connecting a service, with the list read from the server again afterwards. */
export const Connecting: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText("API token"), "invented");
    await userEvent.click(canvas.getByRole("button", { name: "Connect" }));
    await expect(await canvas.findByText("Connected")).toBeInTheDocument();
    await expect(canvas.getByText("Signed in as Robin")).toBeInTheDocument();
  },
};

/** An invented server whose sign-in is confirmed elsewhere between the first read that waits and the next. */
function inventedWaitingClient() {
  let reads = 0;
  let asked = false;
  return new ConnectorClient((async (_url: string, init?: RequestInit) => {
    const confirm = { code: "HALC7YON", url: "https://login.example/device" };
    if (init?.method === "PUT") {
      asked = true;
      return Response.json({ connected: false, confirm });
    }
    if (asked) reads += 1;
    const connected = reads > 1;
    const choice = { id: "microsoft-365", name: "Microsoft 365", connected };
    const fields = [{ name: "tenant", label: "Tenant ID", secret: false }];
    return Response.json([
      { ...choice, fields, ...(asked && !connected && { confirm }) },
    ]);
  }) as typeof fetch);
}

/** A sign-in finished on the service's own page: the panel shows the code, then notices by itself. */
export const ConfirmedElsewhere: Story = {
  render: () => {
    const [client] = useState(inventedWaitingClient);
    return (
      <div className="atlas-console" style={{ width: 402, padding: 16 }}>
        <Connectors.Provider value={client}>
          <ConnectorPanel />
        </Connectors.Provider>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText("Tenant ID"), "example");
    await userEvent.click(canvas.getByRole("button", { name: "Connect" }));
    await expect(await canvas.findByText("HALC7YON")).toBeVisible();
    await expect(
      await canvas.findByText("Connected", {}, { timeout: 8000 }),
    ).toBeVisible();
  },
};
