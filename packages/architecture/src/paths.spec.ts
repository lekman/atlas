import { describe, expect, it } from "bun:test";

import { Paths } from "./paths";

describe("Paths", () => {
  it("tells specs, stories and story helpers from production code", () => {
    expect(Paths.isSpec("packages/a/src/x.spec.ts")).toBe(true);
    expect(Paths.isSpec("packages/a/tests/x.test.ts")).toBe(true);
    expect(Paths.isStory("packages/a/views/P/P.view.stories.tsx")).toBe(true);
    expect(Paths.isStory("packages/ui/src/stories/Demo.tsx")).toBe(true);
    expect(Paths.isCode("packages/a/src/x.ts")).toBe(true);
    expect(Paths.isCode("packages/a/src/x.d.ts")).toBe(false);
  });

  it("names logic and views apart from barrels and types files", () => {
    expect(Paths.isLogic("packages/a/src/travel.ts")).toBe(true);
    expect(Paths.isLogic("packages/a/src/index.ts")).toBe(false);
    expect(Paths.isLogic("packages/a/src/types.ts")).toBe(false);
    expect(Paths.isView("packages/a/views/P/P.view.tsx")).toBe(true);
  });

  it("knows an app's wiring files", () => {
    expect(Paths.isWiring("apps/sidebar/src/console/main.tsx")).toBe(true);
    expect(Paths.isWiring("apps/web/src/App.tsx")).toBe(true);
    expect(Paths.isWiring("packages/ui/src/main.tsx")).toBe(false);
  });

  it("finds the companion files", () => {
    expect(Paths.specFor("packages/a/src/travel.ts")).toBe(
      "packages/a/src/travel.spec.ts",
    );
    expect(Paths.storiesFor("packages/a/views/P/P.view.tsx")).toBe(
      "packages/a/views/P/P.view.stories.tsx",
    );
  });

  it("matches globs: one name for *, any folders for **", () => {
    expect(Paths.matches("packages/a/src/x.ts", "packages/a/**")).toBe(true);
    expect(Paths.matches("packages/a/x.ts", "packages/*/x.ts")).toBe(true);
    expect(Paths.matches("packages/a/b/x.ts", "packages/*/x.ts")).toBe(false);
    expect(Paths.matches("packages/x.ts", "packages/**/x.ts")).toBe(true);
    expect(Paths.matches("packages/a.b/x.ts", "packages/a?b/x.ts")).toBe(false);
  });
});
