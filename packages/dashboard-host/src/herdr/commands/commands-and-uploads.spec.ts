import { describe, expect, test } from "bun:test";
import type { Clock, Hc, HcRun } from "../../core/types";
import { HerdrTerminals } from "../terminals";
import { HerdrCommandsAndUploads } from "./commands-and-uploads";

const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04Z"),
  sleep: async () => {
    // No wait in a spec.
  },
  monotonic: () => 0,
};

const hc: Hc = {
  text: async () =>
    JSON.stringify({ foreground: { pid: 9, argv: ["claude"] } }),
  bytes: async () => new Uint8Array(),
  withInput: async (): Promise<HcRun> => ({
    exitCode: 0,
    stdout: new TextEncoder().encode(
      "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd\n",
    ),
  }),
  installed: () => true,
  follow: async () => {
    // Nothing to follow.
  },
};

const tools = (lines: unknown[][]) => {
  const terminals = new HerdrTerminals(hc);
  terminals.rememberLocal("macbook");
  return new HerdrCommandsAndUploads(terminals, clock, {
    write: (...parts) => lines.push(parts),
  }).handlers();
};

describe("HerdrCommandsAndUploads", () => {
  test("answers both tools with the result as JSON text and as structured content", async () => {
    const handlers = tools([]);
    expect(Object.keys(handlers).sort()).toEqual([
      "herdr_commands",
      "herdr_upload",
    ]);
    const commands = await handlers.herdr_commands?.({ address: "server/t8" });
    expect(commands?.isError).toBe(false);
    expect(JSON.parse(commands?.content[0]?.text ?? "")).toEqual(
      commands?.structuredContent,
    );
    const upload = await handlers.herdr_upload?.({
      address: "server/t8",
      files: [{ name: "a.txt", data: "MQ==" }],
    });
    expect(upload?.structuredContent).toEqual({
      address: "server/t8",
      folder: "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd",
      paths: ["/tmp/x/atlas-uploads/server-t8/up.Ab12Cd/a.txt"],
      fetchedAt: "2026-12-11T21:03:04+00:00",
    });
  });

  test("a failure is logged and answered with its message", async () => {
    const lines: unknown[][] = [];
    const answer = await tools(lines).herdr_upload?.({
      address: "server/t8",
      files: [],
    });
    expect(answer).toEqual({
      content: [{ type: "text", text: "files must list at least one file" }],
      isError: true,
    });
    expect(lines).toEqual([
      ["herdr_upload", "failed:", "files must list at least one file"],
    ]);
  });
});
