import { describe, expect, it } from "bun:test";

import { FileRules } from "./file-rules";

const none = () => false;
const all = () => true;
const lines = (n: number) =>
  Array.from({ length: n }, (_, i) => `// ${i}`).join("\n");

describe("FileRules", () => {
  it("caps a file under 150 lines, and leaves specs alone", () => {
    expect(FileRules.lineCap("a.ts", lines(149))).toEqual([]);
    expect(FileRules.lineCap("a.ts", lines(150))[0]?.rule).toBe("line-cap");
    expect(
      FileRules.check("packages/a/src/a.spec.ts", lines(400), none),
    ).toEqual([]);
  });

  it("asks for a spec beside logic and stories beside a view", () => {
    expect(FileRules.companion("packages/a/src/travel.ts", none)[0]?.rule).toBe(
      "spec-beside-logic",
    );
    expect(FileRules.companion("packages/a/src/travel.ts", all)).toEqual([]);
    expect(
      FileRules.companion("packages/a/views/P/P.view.tsx", none)[0]?.rule,
    ).toBe("stories-beside-view");
    expect(FileRules.companion("packages/a/src/index.ts", none)).toEqual([]);
  });

  it("asks every export for a comment, decorators allowed", () => {
    const text = [
      "/** Documented. */",
      "export class Kept {}",
      "export const bare = 1;",
      "/** Decorated. */",
      "@sealed",
      "export class Marked {}",
      'export { x } from "./x";',
      "export default { a: 1 };",
    ].join("\n");
    expect(FileRules.documented("a.ts", text).map((f) => f.message)).toEqual([
      "exports bare without a /** … */ comment saying what it is for.",
      "exports its default without a /** … */ comment saying what it is for.",
    ]);
  });
});
