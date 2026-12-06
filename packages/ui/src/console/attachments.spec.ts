import { describe, expect, it } from "bun:test";

import { Attachments } from "./attachments";

const MB = 1024 * 1024;

describe("Attachments.add", () => {
  it("adds files that fit", () => {
    const got = Attachments.add(
      [],
      [
        { name: "a.txt", size: 10 },
        { name: "b.png", size: 2 * MB },
      ],
    );
    expect(got.files.map((f) => f.name)).toEqual(["a.txt", "b.png"]);
    expect(got.refused).toBeNull();
  });

  it("leaves out a file over 10 MB and says why", () => {
    const got = Attachments.add([], [{ name: "big.zip", size: 11 * MB }]);
    expect(got.files).toEqual([]);
    expect(got.refused).toBe("big.zip is over 10 MB, the limit for one file.");
  });

  it("leaves out a file that takes the message over 25 MB, and keeps adding smaller ones", () => {
    const current = [
      { name: "a.bin", size: 9 * MB },
      { name: "b.bin", size: 9 * MB },
    ];
    const got = Attachments.add(current, [
      { name: "c.bin", size: 9 * MB },
      { name: "d.txt", size: 1 * MB },
    ]);
    expect(got.files.map((f) => f.name)).toEqual(["a.bin", "b.bin", "d.txt"]);
    expect(got.refused).toBe("c.bin would take the message over 25 MB.");
  });

  it("stops at 20 files", () => {
    const many = Array.from({ length: 21 }, (_, i) => ({
      name: `${i}`,
      size: 1,
    }));
    const got = Attachments.add([], many);
    expect(got.files).toHaveLength(20);
    expect(got.refused).toBe("20 would be more than 20 files.");
  });
});

describe("Attachments.size", () => {
  it("writes sizes in words", () => {
    expect(Attachments.size(820)).toBe("820 B");
    expect(Attachments.size(14 * 1024)).toBe("14 KB");
    expect(Attachments.size(2.4 * MB)).toBe("2.4 MB");
  });
});

describe("Attachments.mention", () => {
  it("adds each path as an @ mention after the message", () => {
    expect(Attachments.mention("Read these", ["/t/a.txt", "/t/b.png"])).toBe(
      "Read these\n\n@/t/a.txt @/t/b.png",
    );
    expect(Attachments.mention("  ", ["/t/a.txt"])).toBe("@/t/a.txt");
  });
});

describe("Attachments.pasted", () => {
  const now = new Date(2026, 11, 6, 9, 5, 7);
  const image = (name: string, type = "image/png") =>
    new File([new Uint8Array(4)], name, { type });

  it("names a pasted image by the time it was pasted", async () => {
    const [named] = await Attachments.pasted([image("image.png")], now);
    expect(named?.name).toBe("pasted-2026-12-06-090507.png");
    expect(named?.type).toBe("image/png");
    expect(named?.size).toBe(4);
  });

  it("numbers each image after the first in one paste", async () => {
    const got = await Attachments.pasted(
      [image("image.png"), image("", "image/jpeg")],
      now,
    );
    expect(got.map((f) => f.name)).toEqual([
      "pasted-2026-12-06-090507.png",
      "pasted-2026-12-06-090507-2.jpg",
    ]);
  });

  it("keeps the name of a file copied with its own", async () => {
    const own = image("gate-4.png");
    const webp = image("image.webp", "image/webp");
    const text = new File(["gate,route"], "", { type: "text/csv" });
    const got = await Attachments.pasted([own, webp, text], now);
    expect(got[0]).toBe(own);
    expect(got[1]).toBe(webp);
    expect(got[2]).toBe(text);
  });
});

describe("Attachments.extension", () => {
  it("writes the ending for an image's type", () => {
    expect(Attachments.extension({ type: "image/png" })).toBe("png");
    expect(Attachments.extension({ type: "image/jpeg" })).toBe("jpg");
    expect(Attachments.extension({ type: "image/svg+xml" })).toBe("svg");
    expect(Attachments.extension({ type: "image/WEBP" })).toBe("webp");
    expect(Attachments.extension({ type: "image/" })).toBe("png");
  });
});
