import { expect, test } from "bun:test";

import { PageStartup } from "./pages";

test("offers only the pages whose file is set", () => {
  expect(PageStartup.options({})).toEqual({});
  expect(
    Object.keys(PageStartup.options({ consoleFile: "/built/index.html" })),
  ).toEqual(["consolePage"]);
  expect(
    Object.keys(
      PageStartup.options({ sidebarFile: "/a.html", consoleFile: "/b.html" }),
    ),
  ).toEqual(["sidebarPage", "consolePage"]);
});
