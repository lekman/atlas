import { describe, expect, test } from "bun:test";
import { RandomIdentifiers } from "./random-identifiers";

describe("RandomIdentifiers", () => {
  test("gives a new version 4 UUID each time, in lower case as uuid4() writes it", () => {
    const identifiers = new RandomIdentifiers();
    const first = identifiers.uuid();
    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(identifiers.uuid()).not.toBe(first);
  });
});
