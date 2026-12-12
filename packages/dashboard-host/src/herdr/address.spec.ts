import { describe, expect, test } from "bun:test";
import { Address } from "./address";

// Not in the Python tests as such: ADDRESS.fullmatch and split_address.
describe("Address", () => {
  test("a terminal, a terminal on a machine, or a name", () => {
    for (const address of ["t3", "server/t8", "my-agent.1", "a_b/c"])
      expect(Address.valid(address)).toBe(true);
  });

  test("anything else is refused", () => {
    for (const address of [
      "",
      "t3; rm -rf /",
      "-x",
      "a/b/c",
      "/t3",
      "t3/",
      "t3\n",
      "x".repeat(65),
    ])
      expect(Address.valid(address)).toBe(false);
    expect(Address.valid("x".repeat(64))).toBe(true);
  });

  test("splits as rpartition does, with this computer for no machine", () => {
    expect(Address.split("server/t8", "macbook")).toEqual(["server", "t8"]);
    expect(Address.split("t3", "macbook")).toEqual(["macbook", "t3"]);
    expect(Address.split("/t3", "macbook")).toEqual(["macbook", "t3"]);
    expect(Address.split("server/", "macbook")).toEqual(["server", ""]);
  });

  test("hc's address drops this computer's name, the console's adds it", () => {
    expect(Address.forHc("macbook/t3", "macbook")).toBe("t3");
    expect(Address.forHc("server/t3", "macbook")).toBe("server/t3");
    expect(Address.forHc("macbook/t3", "")).toBe("macbook/t3");
    expect(Address.full("t3", "macbook")).toBe("macbook/t3");
    expect(Address.full("server/t3", "macbook")).toBe("server/t3");
    expect(Address.full("t3", "")).toBe("t3");
  });
});
