import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FinanceReader, PythonJson } from "@atlas/dashboard-host";
import { FinanceFilesOnDisk } from "./finance-files";

/** An invented pack: round figures in an invented business, with fields Radar does not draw. */
const PACK = {
  date: "2026-03-10",
  readAt: "2026-03-10 17:05 UTC",
  profitUnit: "£",
  tiles: [{ k: "Bank", v: "£10,000", s: "2 accounts", extra: 1 }],
  movements: [
    {
      date: "2026-03-10",
      what: "Invoice paid, Halcyon Labs",
      amount: "£2,000",
    },
  ],
  forecast: {
    title: "March forecast",
    note: "Logged and estimated.",
    totalValue: 6000,
    rows: [
      {
        client: "Halcyon Labs",
        rate: "£75",
        loggedHours: 20,
        estimateHours: 40,
        amount: "£3,000",
        amountValue: 3000,
      },
    ],
  },
  bank: {
    total: "£10,000",
    totalValue: 10000,
    detail: [{ x: 1 }],
    accounts: [{ name: "Current account", amount: "£7,000" }],
  },
  equity: {
    checkPassed: false,
    cashAfterTax: -500,
    nextTaxDue: "2026-04-01",
    legalLimit: 9,
  },
  profitByMonth: [
    ...Array.from({ length: 12 }, (_, i) => ({
      month: `2025-${String(i + 1).padStart(2, "0")}`,
      amount: (i + 1) * 100,
    })),
    { month: "2026-01", amount: -200 },
  ],
  bankByMonth: [{ month: "2026-01", balance: 9000, asAt: "2026-01-31" }],
  hoursByMonth: Array.from({ length: 12 }, (_, i) => ({
    month: `2025-${String(i + 1).padStart(2, "0")}`,
    client: "Halcyon Labs",
    hours: 10,
    amount: 750,
  })),
  pnlYear: { income: 1 },
  actions: [{ text: "left out" }],
};

describe("AdminPackTest", () => {
  let root = "";
  let reader: FinanceReader;
  const write = (name: string, text: string | Uint8Array) =>
    writeFileSync(join(root, name), text);

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "admin-pack-"));
    write(
      "day.json",
      JSON.stringify({ adminPack: join(root, "{date} pack.json") }),
    );
    reader = new FinanceReader(
      new FinanceFilesOnDisk(join(root, "day.json"), "/home"),
    );
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test("reads the newest pack of the last two weeks", async () => {
    write(
      "2026-03-01 pack.json",
      JSON.stringify({ ...PACK, date: "2026-03-01" }),
    );
    write("2026-03-10 pack.json", JSON.stringify(PACK));
    const got = await reader.read("2026-03-12");
    expect(got.fetchedFor).toBe("2026-03-10");
    expect((got.pack as { date: string }).date).toBe("2026-03-10");
    expect(got.newerUnreadable).toBe(false);
  });

  test("reads the json block of a note when the json file is missing", async () => {
    write(
      "2026-03-10 pack.md",
      `# Finance\n\nWords first.\n\n\`\`\`json\n${PythonJson.dumps(PACK)}\n\`\`\`\n`,
    );
    const got = await reader.read("2026-03-10");
    expect((got.pack as { profitUnit: string }).profitUnit).toBe("£");
  });

  test("keeps only what radar draws", async () => {
    write("2026-03-10 pack.json", JSON.stringify(PACK));
    const pack = (await reader.read("2026-03-10")).pack as Record<
      string,
      unknown[]
    >;
    expect(pack).not.toHaveProperty("pnlYear");
    expect(pack).not.toHaveProperty("actions");
    expect(pack.tiles).toEqual([{ k: "Bank", v: "£10,000", s: "2 accounts" }]);
    expect((pack.forecast as unknown as { rows: unknown }).rows).toEqual([
      {
        client: "Halcyon Labs",
        loggedHours: 20,
        estimateHours: 40,
        amount: "£3,000",
      },
    ]);
    expect(pack.bank).toEqual({
      total: "£10,000",
      accounts: [{ name: "Current account", amount: "£7,000" }],
    } as never);
    expect(pack.equity).toEqual({
      checkPassed: false,
      cashAfterTax: -500,
      nextTaxDue: "2026-04-01",
    } as never);
    expect(pack.profitByMonth).toHaveLength(12);
    expect(pack.profitByMonth?.at(-1)).toEqual({
      month: "2026-01",
      amount: -200,
    });
    const months = [
      ...new Set(
        (pack.hoursByMonth as { month: string }[]).map((r) => r.month),
      ),
    ].sort();
    expect(months).toEqual(
      ["07", "08", "09", "10", "11", "12"].map((m) => `2025-${m}`),
    );
  });

  test("gives no pack when there is none or no configuration", async () => {
    expect(await reader.read("2026-03-10")).toEqual({
      pack: null,
      fetchedFor: null,
      newerUnreadable: false,
    });
    write("2026-02-20 pack.json", JSON.stringify(PACK));
    expect((await reader.read("2026-03-10")).pack).toBeNull();
    write("day.json", "{}");
    write("2026-03-10 pack.json", JSON.stringify(PACK));
    expect((await reader.read("2026-03-10")).pack).toBeNull();
  });

  test("skips a pack that is not json", async () => {
    write("2026-03-10 pack.json", "not json");
    write("2026-03-09 pack.json", JSON.stringify(PACK));
    const got = await reader.read("2026-03-10");
    expect(got.fetchedFor).toBe("2026-03-09");
    expect(got.newerUnreadable).toBe(true);
  });

  test("skips a pack that is not utf 8", async () => {
    write(
      "2026-03-10 pack.json",
      new Uint8Array([0xff, 0xfe, ...new TextEncoder().encode(" not text")]),
    );
    write("2026-03-09 pack.json", JSON.stringify(PACK));
    const got = await reader.read("2026-03-10");
    expect(got.fetchedFor).toBe("2026-03-09");
    expect(got.newerUnreadable).toBe(true);
  });
});

describe("FinanceFilesOnDisk", () => {
  test("makes ~ the home folder, and leaves other paths as they are", () => {
    const files = new FinanceFilesOnDisk("/nowhere/day.json", "/Users/someone");
    expect(files.expand("~/Finance/{date}.json")).toBe(
      "/Users/someone/Finance/{date}.json",
    );
    expect(files.expand("~")).toBe("/Users/someone");
    expect(files.expand("/srv/pack.json")).toBe("/srv/pack.json");
  });

  test("reads no day.json as none, and a missing file as null", async () => {
    const files = new FinanceFilesOnDisk("/nowhere/day.json", "/home");
    expect(await files.configuration()).toBeNull();
    expect(await files.read("/nowhere/pack.json")).toBeNull();
  });
});
