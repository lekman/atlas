import { describe, expect, test } from "bun:test";
import { FakePorts } from "../tests/commander-fakes";
import { FinanceReader } from "./finance-reader";

const reader = (fakes: FakePorts) => new FinanceReader(fakes.ports().finance);

describe("FinanceReader", () => {
  test("reads day.json's adminPack, with ~ as the home folder", async () => {
    const fakes = new FakePorts();
    fakes.dayConfiguration = JSON.stringify({
      adminPack: "~/Finance/{date} pack.json",
    });
    fakes.files["/home/Finance/2026-03-08 pack.json"] =
      '{"date": "2026-03-08"}';
    const got = await reader(fakes).read("2026-03-10");
    expect(got.fetchedFor).toBe("2026-03-08");
    expect((got.pack as { date: string }).date).toBe("2026-03-08");
  });

  test("names no pack when day.json is missing, not JSON, not an object, or blank", async () => {
    for (const text of [
      null,
      "not json",
      '["a"]',
      '{"adminPack": "  "}',
      '{"adminPack": 3}',
    ]) {
      const fakes = new FakePorts();
      fakes.dayConfiguration = text;
      fakes.files["/p/2026-03-10.json"] = "{}";
      expect(await reader(fakes).read("2026-03-10")).toEqual({
        pack: null,
        fetchedFor: null,
        newerUnreadable: false,
      });
    }
  });

  test("goes back fourteen days and no more", async () => {
    const fakes = new FakePorts();
    fakes.dayConfiguration = JSON.stringify({ adminPack: "/p/{date}.json" });
    fakes.files["/p/2026-02-24.json"] = '{"date": "2026-02-24"}';
    expect((await reader(fakes).read("2026-03-10")).fetchedFor).toBe(
      "2026-02-24",
    );
    expect((await reader(fakes).read("2026-03-11")).pack).toBeNull();
  });

  test("falls back past a file it cannot read, and says a newer one was there", async () => {
    const fakes = new FakePorts();
    fakes.dayConfiguration = JSON.stringify({ adminPack: "/p/{date}.json" });
    fakes.files["/p/2026-03-10.json"] = new Error("not UTF-8");
    fakes.files["/p/2026-03-10.md"] = "no block";
    fakes.files["/p/2026-03-09.md"] = '```json\n{"date": "2026-03-09"}\n```';
    const got = await reader(fakes).read("2026-03-10");
    expect(got.fetchedFor).toBe("2026-03-09");
    expect(got.newerUnreadable).toBe(true);
  });
});
