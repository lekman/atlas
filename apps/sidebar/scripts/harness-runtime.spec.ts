import { describe, expect, test } from "bun:test";

import { csp, nonce, shim, wrapPage } from "./harness-runtime";

interface Mcp {
  callTool(
    server: string,
    tool: string,
    args?: Record<string, unknown>,
  ): Promise<{ structuredContent?: Record<string, unknown> }>;
}
interface Page {
  claude: { use(name: string): Promise<unknown> };
  __offline?: boolean;
  __calls?: unknown[];
}

/** Runs the stand-in against a made-up window and gives back its MCP. */
async function standIn(over: Partial<Page> = {}) {
  const window = { ...over } as Page;
  new Function("window", shim)(window);
  return { window, mcp: (await window.claude.use("mcp")) as Mcp };
}

describe("the stand-in runtime", () => {
  test("answers a known tool and records the call", async () => {
    const { window, mcp } = await standIn();
    const thread = await mcp.callTool("host:dashboard", "herdr_thread", {
      address: "server/t8",
    });
    expect(thread.structuredContent?.address).toBe("server/t8");
    expect(window.__calls).toHaveLength(1);
  });

  test("refuses a tool it does not know, and every local tool when offline", async () => {
    const { mcp } = await standIn();
    await expect(mcp.callTool("host:dashboard", "nothing")).rejects.toEqual({
      code: "not_granted",
    });
    const offline = await standIn({ __offline: true });
    await expect(
      offline.mcp.callTool("host:dashboard", "worklist"),
    ).rejects.toEqual({ code: "server_not_connected" });
  });

  test("refuses the host to a page that has none", async () => {
    const { window } = await standIn();
    await expect(window.claude.use("host")).rejects.toEqual({
      code: "not_granted",
    });
  });
});

describe("wrapping a page", () => {
  test("adds the policy, the stand-in and the nonce to every script", () => {
    const page = wrapPage(
      "<!doctype html><script>run()</script>",
      "window.__x = 1",
    );
    expect(page).toContain(`content="${csp}"`);
    expect(page).toContain(`<script nonce="${nonce}">window.__x = 1</script>`);
    expect(page).toContain(`<script nonce="${nonce}">run()</script>`);
    expect(page.match(/<!doctype html>/gi)).toHaveLength(1);
  });
});
