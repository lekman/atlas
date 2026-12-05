import { describe, expect, it } from "bun:test";

import { UploadFiles } from "./upload-files";

describe("UploadFiles.encode", () => {
  it("gives each file's name and bytes in base64", async () => {
    const file = new File(["gate,route\n"], "yard-routes.csv");
    expect(await UploadFiles.encode([file])).toEqual([
      { name: "yard-routes.csv", data: btoa("gate,route\n") },
    ]);
  });

  it("encodes a file larger than one chunk whole", () => {
    const bytes = new Uint8Array(100_000).map((_, i) => i % 256);
    const back = Uint8Array.from(atob(UploadFiles.base64(bytes)), (c) =>
      c.charCodeAt(0),
    );
    expect(back).toEqual(bytes);
  });
});

describe("UploadFiles.paths", () => {
  it("reads where each file landed", () => {
    const answer = { paths: ["/tmp/atlas-uploads/server-t8/up.A1/a.txt"] };
    expect(UploadFiles.paths(answer, 1)).toEqual(answer.paths);
  });

  it("takes no answer that misses a file or names no full path", () => {
    expect(UploadFiles.paths({ paths: [] }, 1)).toBeNull();
    expect(UploadFiles.paths({ paths: ["a.txt"] }, 1)).toBeNull();
    expect(UploadFiles.paths("refused", 1)).toBeNull();
  });
});
