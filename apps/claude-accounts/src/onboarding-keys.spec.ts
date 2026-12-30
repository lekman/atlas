import { describe, expect, it } from "bun:test";

import { OnboardingKeys } from "./onboarding-keys";

const home = {
  hasCompletedOnboarding: true,
  lastOnboardingVersion: "2.1.0",
  installMethod: "native",
  autoUpdates: false,
  sonnet45MigrationComplete: true,
  oauthAccount: {
    accountUuid: "home-account",
    emailAddress: "you@example.com",
  },
  userID: "home-user",
  machineID: "home-machine",
  anonymousId: "home-anonymous",
  cachedUsageUtilization: { fetchedAtMs: 1 },
  primaryApiKey: "never-copied",
  projects: {
    "/work/depot": {
      hasTrustDialogAccepted: true,
      allowedTools: ["Bash"],
      lastCost: 3,
    },
    "/work/harbour": { hasTrustDialogAccepted: false },
  },
};

describe("OnboardingKeys", () => {
  it("carries the first-run keys and project trust, nothing bound to an account", () => {
    const { file, carried } = OnboardingKeys.carry({ mcpServers: {} }, home);
    expect(file).toEqual({
      mcpServers: {},
      hasCompletedOnboarding: true,
      lastOnboardingVersion: "2.1.0",
      installMethod: "native",
      autoUpdates: false,
      sonnet45MigrationComplete: true,
      projects: { "/work/depot": { hasTrustDialogAccepted: true } },
    });
    expect(carried).toBe(6);
  });

  it("keeps what the folder already has", () => {
    const { file } = OnboardingKeys.carry(
      {
        lastOnboardingVersion: "2.2.0",
        oauthAccount: { accountUuid: "folder-account" },
        projects: { "/work/depot": { hasTrustDialogAccepted: false } },
      },
      home,
    );
    expect(file.lastOnboardingVersion).toBe("2.2.0");
    expect(file.oauthAccount).toEqual({ accountUuid: "folder-account" });
    expect(file.projects).toEqual({
      "/work/depot": { hasTrustDialogAccepted: false },
    });
  });

  it("carries nothing without a home file", () => {
    expect(OnboardingKeys.carry({ a: 1 }, null)).toEqual({
      file: { a: 1 },
      carried: 0,
    });
  });
});
