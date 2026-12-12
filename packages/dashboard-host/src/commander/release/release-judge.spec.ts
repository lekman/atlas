import { describe, expect, test } from "bun:test";
import { ReleaseJudge } from "./release-judge";

describe("ReleaseJudge.environmentState", () => {
  test("judges one environment against its head", () => {
    expect(ReleaseJudge.environmentState(null)).toBeNull();
    expect(ReleaseJudge.environmentState({ state: "queued" })).toBe(
      "deploying",
    );
    expect(
      ReleaseJudge.environmentState({
        state: "error",
        deployed: "a",
        head: "a",
      }),
    ).toBe("failed");
    expect(ReleaseJudge.environmentState({ deployed: "" })).toBe("none");
    expect(ReleaseJudge.environmentState({ deployed: "a", head: "a" })).toBe(
      "ok",
    );
    expect(ReleaseJudge.environmentState({ deployed: "a", head: "b" })).toBe(
      "behind",
    );
    expect(ReleaseJudge.environmentState({ deployed: "a" })).toBe("behind");
  });
});

describe("ReleaseJudge.report", () => {
  test("counts the synced repositories and lists the drifted ones by name", () => {
    const ok = { deployed: "a", head: "a" };
    const report = ReleaseJudge.report(
      {
        branch: "release/2026.12",
        rows: [
          {
            repo: "kestrel-depot",
            release: "r1",
            envs: { development: ok, staging: { deployed: "a", head: "b" } },
          },
          {
            repo: "halcyon-helpdesk",
            release: "r1",
            envs: { staging: ok, production: ok },
          },
          {
            repo: "meridian-ledger",
            error: "gh: Not Found",
            envs: { staging: null },
          },
          { repo: "larchwood-site", release: null, envs: { production: ok } },
          { repo: "tooling", release: "r1", envs: { development: ok } },
        ],
        drift: [
          ["staging is behind", "main is ahead by 3"],
          [],
          null,
          ["no release"],
          null,
        ],
      },
      new Date("2026-12-11T09:30:00.250Z"),
    );
    expect(report).toEqual({
      branch: "release/2026.12",
      checkedAt: "2026-12-11T09:30:00+00:00",
      total: 4,
      synced: 1,
      drifted: [
        {
          repo: "kestrel-depot",
          reasons: ["staging is behind"],
          envs: { development: "ok", staging: "behind" },
        },
        {
          repo: "larchwood-site",
          reasons: ["no release"],
          envs: { production: "ok" },
        },
        {
          repo: "meridian-ledger",
          reasons: ["could not read: gh: Not Found"],
          envs: {},
        },
      ],
    });
  });

  test("fails as Python did on a row with no release field", () => {
    const run = {
      branch: "b",
      rows: [{ repo: "x", envs: { staging: {} } }],
      drift: [[]],
    };
    expect(() => ReleaseJudge.report(run, new Date())).toThrow("'release'");
  });
});
