import { describe, expect, test } from "bun:test";
import { ClientMapsShape } from "./client-maps";

describe("ClientMapsShape", () => {
  test("shapes clients.json", () => {
    const maps = ClientMapsShape.of({
      headings: { "Halcyon Labs": "halcyon", "Kestrel Freight": "kestrel" },
      names: { halcyon: "Halcyon Labs", count: 3 },
      githubOrgs: { halcyon: "halcyon-labs" },
    });
    expect(maps).toEqual({
      headings: { "halcyon labs": "halcyon", "kestrel freight": "kestrel" },
      names: { halcyon: "Halcyon Labs", count: "3", other: "Other" },
      githubOrgs: { halcyon: "halcyon-labs" },
    });
  });

  test("keeps a file's own name for other, and gives empty maps without a file", () => {
    expect(ClientMapsShape.of({ names: { other: "Misc" } }).names).toEqual({
      other: "Misc",
    });
    expect(ClientMapsShape.of({})).toEqual({
      headings: {},
      names: { other: "Other" },
      githubOrgs: {},
    });
    expect(ClientMapsShape.of({ headings: null }).headings).toEqual({});
  });

  test("fails as Python did on a file that is no object", () => {
    expect(() => ClientMapsShape.of([])).toThrow(
      "'list' object has no attribute 'get'",
    );
    expect(() => ClientMapsShape.of(null)).toThrow(
      "'NoneType' object has no attribute 'get'",
    );
  });
});
