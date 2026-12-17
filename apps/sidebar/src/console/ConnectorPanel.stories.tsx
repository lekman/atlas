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
