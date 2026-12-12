import { describe, expect, test } from "bun:test";
import { HerdrError } from "../errors";
import { TarArchive } from "./tar-archive";
import { UPLOAD_FILE_MAX, UPLOAD_FILES_MAX, UPLOAD_NAME_MAX } from "./types";
import { UploadFiles } from "./upload-files";
import { UploadNames } from "./upload-names";

const encoded = (data: Uint8Array | string): string =>
  Buffer.from(
    typeof data === "string" ? new TextEncoder().encode(data) : data,
  ).toString("base64");

const names = (files: { name: string }[]) => files.map((f) => f.name);

describe("UploadNames, through decode", () => {
  test("repeated long names stay within the limit", () => {
    for (const name of [
      `${"a".repeat(96)}.txt`,
      "a".repeat(100),
      `a.${"b".repeat(97)}`,
    ]) {
      const got = UploadFiles.decode(
        Array(12).fill({ name, data: encoded("1") }),
      );
      expect(new Set(names(got)).size).toBe(12);
      expect(got.every((f) => f.name.length <= UPLOAD_NAME_MAX)).toBe(true);
      TarArchive.of(got);
    }
  });

  test("repeated names get a number", () => {
    const got = UploadFiles.decode([
      { name: "a.txt", data: encoded("1") },
      { name: "a.txt", data: encoded("2") },
    ]);
    expect(names(got)).toEqual(["a.txt", "a-2.txt"]);
  });

  test("names that differ only in case get a number", () => {
    const given = [
      "Report.pdf",
      "report.pdf",
      "REPORT.PDF",
      "report-2.pdf",
      "../Report.pdf",
    ];
    const got = names(
      UploadFiles.decode(given.map((g) => ({ name: g, data: encoded("1") }))),
    );
    expect(got).toEqual([
      "Report.pdf",
      "report-3.pdf",
      "REPORT-4.PDF",
      "report-2.pdf",
      "Report-5.pdf",
    ]);
    expect(new Set(got.map((n) => n.toLowerCase())).size).toBe(given.length);
    for (const name of got) expect(name).toBe(UploadNames.safe(name));
  });

  test("a name the sender gave is always that file", () => {
    const given = ["a.txt", "A.txt", "a-2.txt", "a-3.TXT", "a.txt"];
    const files = UploadFiles.decode(
      given.map((g, i) => ({ name: g, data: encoded(String(i)) })),
    );
    const lower = new Set(given.map((g) => g.toLowerCase()));
    for (const { name, data } of files)
      if (lower.has(name.toLowerCase())) {
        const first = given.findIndex(
          (g) => g.toLowerCase() === name.toLowerCase(),
        );
        expect(new TextDecoder().decode(data)).toBe(String(first));
      }
    expect(new Set(files.map((f) => f.name.toLowerCase())).size).toBe(
      given.length,
    );
  });

  test("an oversized file is refused before it is decoded", () => {
    const data = "!".repeat(Math.ceil(UPLOAD_FILE_MAX / 3) * 4 + 4);
    expect(() => UploadFiles.decode([{ name: "big.bin", data }])).toThrow(
      /limit for one file/,
    );
    expect(() => UploadFiles.decode([{ name: "big.bin", data }])).toThrow(
      HerdrError,
    );
  });
});

describe("UploadCaps", () => {
  test("one file over its limit", () => {
    const big = encoded(new Uint8Array(UPLOAD_FILE_MAX + 1).fill(120));
    expect(() => UploadFiles.decode([{ name: "big.bin", data: big }])).toThrow(
      new HerdrError("big.bin is over the 10 MB limit for one file"),
    );
  });

  test("all files over the message limit", () => {
    const nine = encoded(new Uint8Array(9 * 2 ** 20).fill(120));
    const files = [0, 1, 2].map((i) => ({ name: `${i}.bin`, data: nine }));
    expect(() => UploadFiles.decode(files)).toThrow(
      new HerdrError("the files are over the 25 MB limit for one message"),
    );
  });

  test("too many files and bad data", () => {
    expect(() =>
      UploadFiles.decode(
        Array(UPLOAD_FILES_MAX + 1).fill({ name: "a", data: "" }),
      ),
    ).toThrow(new HerdrError("at most 20 files go with one message"));
    expect(() =>
      UploadFiles.decode([{ name: "a.txt", data: "not base64!" }]),
    ).toThrow(/base64/);
    expect(() => UploadFiles.decode([])).toThrow(HerdrError);
  });

  // Not in the Python tests: the other refusals, word for word.
  test("refuses what is not a list of files", () => {
    const refusals: [unknown, string][] = [
      [undefined, "files must list at least one file"],
      [{ name: "a" }, "files must list at least one file"],
      [["a"], "each file needs a name and its data in base64"],
      [
        [{ name: "a", data: 1 }],
        "each file needs a name and its data in base64",
      ],
      [[{ data: "MQ" }], "file isn't valid base64"],
      [[{ name: "x y.txt", data: "é" }], "x_y.txt isn't valid base64"],
    ];
    for (const [files, message] of refusals)
      expect(() => UploadFiles.decode(files)).toThrow(new HerdrError(message));
  });
});
