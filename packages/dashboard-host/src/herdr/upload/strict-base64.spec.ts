import { describe, expect, test } from "bun:test";
import { StrictBase64 } from "./strict-base64";

const text = (bytes: Uint8Array | null): string | null =>
  bytes === null ? null : new TextDecoder().decode(bytes);

// Each case was checked against Python 3.9's base64.b64decode(data, validate=True).
describe("StrictBase64", () => {
  test("decodes the alphabet with the padding Python accepts", () => {
    expect(text(StrictBase64.decode(""))).toBe("");
    expect(text(StrictBase64.decode("MQ=="))).toBe("1");
    expect(text(StrictBase64.decode("YWI="))).toBe("ab");
    expect(text(StrictBase64.decode("YWJj"))).toBe("abc");
    expect(text(StrictBase64.decode("YWJj="))).toBe("abc");
    expect(text(StrictBase64.decode("YWJj=="))).toBe("abc");
    expect(text(StrictBase64.decode("YWI=="))).toBe("ab");
    expect(text(StrictBase64.decode("="))).toBe("");
    expect(text(StrictBase64.decode("QR=="))).toBe("A");
    expect(Array.from(StrictBase64.decode("+/8=") ?? [])).toEqual([251, 255]);
  });

  test("refuses what Python refuses", () => {
    for (const bad of [
      "MQ",
      "MQ=",
      "YWI",
      "Y",
      "YWJjZ",
      "YWJjZ===",
      "not base64!",
      "MQ==MQ==",
      "M Q==",
      "MQ==\n",
      "é",
    ])
      expect(StrictBase64.decode(bad)).toBeNull();
  });
});
