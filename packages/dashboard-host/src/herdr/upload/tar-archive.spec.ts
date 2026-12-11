import { describe, expect, test } from "bun:test";
import { TarArchive } from "./tar-archive";

/** A field of a tar header, up to its first NUL. */
const field = (block: Uint8Array, offset: number, width: number): string => {
  const text = new TextDecoder().decode(block.subarray(offset, offset + width));
  const end = text.indexOf("\0");
  return end < 0 ? text : text.slice(0, end);
};

/** Each member of a USTAR archive: its name, whether it is a plain file, its mode and its bytes. */
const members = (archive: Uint8Array) => {
  const found: {
    name: string;
    plain: boolean;
    mode: number;
    data: Uint8Array;
  }[] = [];
  let at = 0;
  while (at + 512 <= archive.length && archive[at] !== 0) {
    const block = archive.subarray(at, at + 512);
    const size = Number.parseInt(field(block, 124, 12), 8);
    found.push({
      name: field(block, 0, 100),
      plain: field(block, 156, 1) === "0",
      mode: Number.parseInt(field(block, 100, 8), 8),
      data: archive.slice(at + 512, at + 512 + size),
    });
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return found;
};

const bytes = (text: string) => new TextEncoder().encode(text);

describe("TarArchive", () => {
  test("the archive holds only plain files at its top", () => {
    const archive = TarArchive.of([{ name: "a.txt", data: bytes("1") }]);
    expect(members(archive).map((m) => [m.name, m.plain, m.mode])).toEqual([
      ["a.txt", true, 0o600],
    ]);
  });

  // Not in the Python tests: the header Python's tarfile wrote for the same file.
  test("writes the header Python's tarfile writes", () => {
    const header = TarArchive.of([
      { name: "a.txt", data: Uint8Array.of(1) },
    ]).subarray(0, 512);
    const expected = new Uint8Array(512);
    expected.set(bytes("a.txt"), 0);
    expected.set(
      bytes(
        "0000600\u00000000000\u00000000000\u000000000000001\u000000000000000\u0000006705\u0000 0",
      ),
      100,
    );
    expected.set(bytes("ustar\u000000"), 257);
    expect(Array.from(header)).toEqual(Array.from(expected));
  });

  test("pads each file to a block and the archive to a 10240-byte record", () => {
    const files = [
      { name: "b.png", data: new Uint8Array(512).fill(7) },
      { name: "c", data: new Uint8Array(513).fill(8) },
      { name: "d".repeat(100), data: new Uint8Array(10000).fill(9) },
    ];
    const archive = TarArchive.of(files);
    expect(archive.length).toBe(20480);
    expect(members(archive).map((m) => [m.name, m.data])).toEqual(
      files.map((f) => [f.name, f.data]),
    );
    expect(TarArchive.of([]).length).toBe(10240);
  });

  test("tar itself reads it", async () => {
    const archive = TarArchive.of([
      { name: "a.txt", data: bytes("alpha") },
      { name: "b.png", data: Uint8Array.of(0x89, 0x50) },
    ]);
    const run = Bun.spawn(["tar", "-tvf", "-"], {
      stdin: archive,
      stdout: "pipe",
    });
    const listed = await new Response(run.stdout).text();
    expect(await run.exited).toBe(0);
    const lines = listed.trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^-rw------- .* 5 .*a\.txt$/);
    expect(lines[1]).toMatch(/^-rw------- .* 2 .*b\.png$/);
  });
});
