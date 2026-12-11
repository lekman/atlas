import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { Sha1 } from "./sha1";

describe("Sha1", () => {
  test("hashes the standard examples", () => {
    expect(Sha1.hex("abc")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(Sha1.hex("")).toBe("da39a3ee5e6b4b0d3255bfef95601890afd80709");
  });

  test("agrees with node:crypto on UTF-8 text of every length around a block", () => {
    for (let size = 0; size < 200; size++) {
      const text = `- [ ] 🔴 **Halcyon Labs** ${"é".repeat(size)}`;
      expect(Sha1.hex(text)).toBe(
        createHash("sha1").update(text, "utf8").digest("hex"),
      );
    }
  });
});
