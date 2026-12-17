import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { markPage, servePage, sidebarPageFile } from "./sidebar-page";

const get = (method = "GET") =>
  new Request("http://atlas.test/console", { method });

describe("the pages", () => {
  test("carry the server marker in their head", () => {
    expect(markPage("<html><head></head></html>")).toContain(
      '<head>\n    <meta name="atlas-runtime" content="server" />',
    );
    expect(markPage("<p>x</p>", ["monday.com"])).toContain(
      'data-connectors="monday.com"',
    );
    expect(markPage("<p>x</p>").startsWith("<meta")).toBe(true);
  });

  test("are read from their file, and missing when it is", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-page-"));
    try {
      const file = join(folder, "console.html");
      expect(sidebarPageFile(file)()).toBeUndefined();
      writeFileSync(file, "<html><head></head></html>");
      expect(sidebarPageFile(file)()).toContain("atlas-runtime");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("are served by GET, not framed by any rule, and never cached", async () => {
    const answer = servePage(get(), () => "<html></html>", "console");
    expect(answer.status).toBe(200);
    expect(answer.headers.get("cache-control")).toBe("no-store");
    expect(answer.headers.get("x-frame-options")).toBeNull();
    expect(servePage(get("POST"), () => "", "console").status).toBe(405);
    const none = servePage(get(), undefined, "console");
    expect(none.status).toBe(404);
    expect(await none.text()).toBe("The console is not built on this server.");
  });
});
