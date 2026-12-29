import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { idTaken } from "./id-taken";

describe("idTaken", () => {
  test("a client's ID is taken", () => {
    const client = sampleDataset.clients[0];
    expect(client).toBeDefined();
    expect(idTaken(sampleDataset, client?.id ?? "")).toBe(true);
  });

  test("an account's ID is taken", () => {
    const account = sampleDataset.accounts[0];
    expect(account).toBeDefined();
    expect(idTaken(sampleDataset, account?.id ?? "")).toBe(true);
  });

  test("an agent's ID is taken", () => {
    expect(idTaken(sampleDataset, sampleDataset.agents[0]?.id ?? "")).toBe(
      true,
    );
  });

  test("an unused ID is free", () => {
    expect(idTaken(sampleDataset, "nothing-has-this-id")).toBe(false);
  });
});
