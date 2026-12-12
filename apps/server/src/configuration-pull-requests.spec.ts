import { describe, expect, it } from "bun:test";

import { PullRequestConfigurations } from "./configuration-pull-requests";

const state = { ATLAS_GITHUB_STATE_DIR: "/state/gh-events" };

describe("PullRequestConfigurations", () => {
  it("is off without GitHub state, or when turned off", () => {
    expect(PullRequestConfigurations.read({})).toEqual({});
    expect(
      PullRequestConfigurations.read({ ...state, ATLAS_PULL_REQUESTS: "off" }),
    ).toEqual({});
  });

  it("finds Homebrew's gh and gh-events' accounts by default", () => {
    const found = PullRequestConfigurations.read(
      state,
      (path) => path === "/usr/local/bin/gh",
      "/home/someone",
    );
    expect(found.pullRequests).toEqual({
      command: "/usr/local/bin/gh",
      accountsFile: "/home/someone/.config/gh-events/config.json",
    });
  });

  it("takes the command and the accounts file it is given", () => {
    const found = PullRequestConfigurations.read(
      {
        ...state,
        ATLAS_GITHUB_COMMAND: " /opt/bin/gh ",
        ATLAS_GITHUB_ACCOUNTS_FILE: "/etc/accounts.json",
      },
      () => false,
    );
    expect(found.pullRequests).toEqual({
      command: "/opt/bin/gh",
      accountsFile: "/etc/accounts.json",
    });
    expect(
      PullRequestConfigurations.read(state, () => false).pullRequests?.command,
    ).toBe("gh");
  });
});
