import { describe, expect, test } from "bun:test";
import { FakePorts } from "../tests/commander-fakes";
import { TaskPulls } from "./task-pulls";

const pr = (
  number: number,
  state: string,
  updatedAt: string,
  ended: string | null = null,
) => ({
  number,
  title: `Change ${number}`,
  url: `https://github.com/halcyon-labs/helpdesk/pull/${number}`,
  state,
  updatedAt,
  mergedAt: ended,
  repository: { nameWithOwner: "halcyon-labs/helpdesk" },
});

const pulls = (fakes: FakePorts) => {
  const ports = fakes.ports();
  return new TaskPulls(ports.github, ports.configuration, ports.clock);
};

describe("TaskPulls", () => {
  test("searches the client's organisation for the tracker key, open first, recent closed only", async () => {
    const fakes = new FakePorts();
    const asked: (readonly string[])[] = [];
    fakes.graphql = (args) => {
      asked.push(args);
      const nodes = [
        pr(1, "MERGED", "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z"),
        pr(2, "OPEN", "2026-12-01T00:00:00Z"),
        pr(3, "MERGED", "2026-10-01T00:00:00Z", "2026-10-01T00:00:00Z"),
        {},
      ];
      return {
        exitCode: 0,
        stdout: JSON.stringify({ data: { search: { nodes } } }),
        stderr: "",
      };
    };
    const got = await pulls(fakes).pulls({
      key: " HL-7 ",
      customer: "halcyon",
    });
    expect(asked[0]?.at(-1)).toBe(
      'q="HL-7" org:halcyon-labs is:pr sort:updated-desc',
    );
    expect((got.prs as { number: number }[]).map((p) => p.number)).toEqual([
      2, 1,
    ]);
    expect(got.linked).toBe(false);
    expect(got.fetchedAt).toBe("2026-12-11T09:30:00+00:00");
  });

  test("reads a tracker that is itself a pull request", async () => {
    const fakes = new FakePorts();
    const asked: (readonly string[])[] = [];
    fakes.graphql = (args) => {
      asked.push(args);
      const data = {
        repository: { pullRequest: pr(4, "OPEN", "2026-12-01T00:00:00Z") },
      };
      return { exitCode: 0, stdout: JSON.stringify({ data }), stderr: "" };
    };
    const got = await pulls(fakes).pulls({ key: "halcyon-labs/helpdesk#4" });
    expect(asked[0]?.slice(2)).toEqual([
      "-f",
      "o=halcyon-labs",
      "-f",
      "r=helpdesk",
      "-F",
      "n=4",
    ]);
    expect((got.prs as unknown[]).length).toBe(1);
  });

  test("reads the linked pull requests instead, whatever their state, and keeps them a minute", async () => {
    const fakes = new FakePorts();
    let runs = 0;
    fakes.graphql = () => {
      runs++;
      const data = {
        p0: { pullRequest: pr(5, "CLOSED", "2026-01-01T00:00:00Z") },
        p1: { pullRequest: null },
      };
      return {
        exitCode: 1,
        stdout: JSON.stringify({ data }),
        stderr: "partial",
      };
    };
    const tool = pulls(fakes);
    const args = {
      key: "HL-7",
      customer: "halcyon",
      linked: ["halcyon-labs/helpdesk#5", 3, "nope"],
    };
    const got = await tool.pulls(args);
    expect(got).toMatchObject({ linked: true });
    expect((got.prs as unknown[]).length).toBe(1);
    await tool.pulls(args);
    expect(runs).toBe(1);
    await fakes.clock.sleep(61);
    await tool.pulls(args);
    expect(runs).toBe(2);
  });

  test("has nothing to search by without a key or the client's organisation", async () => {
    const fakes = new FakePorts();
    fakes.graphql = () => {
      throw new Error("gh was not to run");
    };
    for (const args of [{ key: "" }, { key: "KF-1", customer: "kestrel" }])
      expect(await pulls(fakes).pulls(args)).toEqual({
        prs: [],
        fetchedAt: "2026-12-11T09:30:00+00:00",
        note: "no tracker key to search by",
      });
  });

  test("passes gh's last words on when it fails", async () => {
    const fakes = new FakePorts();
    fakes.graphql = () => ({
      exitCode: 1,
      stdout: "",
      stderr: "error\ngh: Not Found (HTTP 404)\n",
    });
    await expect(
      pulls(fakes).pulls({ key: "HL-7", customer: "halcyon" }),
    ).rejects.toThrow("GitHub didn't answer: gh: Not Found (HTTP 404)");
    await expect(
      pulls(fakes).pulls({ linked: ["halcyon-labs/helpdesk#5"] }),
    ).rejects.toThrow("GitHub didn't answer: gh: Not Found (HTTP 404)");
  });
});
