import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DetailsIndex } from "@atlas/dashboard-host";
import { DiskVaultFiles } from "./disk-vault-files";

const root = realpathSync(mkdtempSync(join(tmpdir(), "vault-files-")));
const vault = join(root, "Vault");
afterAll(() => rmSync(root, { recursive: true, force: true }));

for (const folder of [
  "Projects/Halcyon Labs",
  ".obsidian",
  "_templates",
  "Archive",
])
  mkdirSync(join(vault, folder), { recursive: true });
writeFileSync(join(vault, "Dashboard.md"), "# Dashboard");
writeFileSync(join(vault, "Projects/Halcyon Labs/Cut-over.md"), "# Cut-over");
writeFileSync(join(vault, ".obsidian/hidden.md"), "");
writeFileSync(join(vault, "_templates/template.md"), "");
writeFileSync(join(vault, "Archive/Old.md"), "");
writeFileSync(join(root, "outside.md"), "outside");
symlinkSync(join(root, "outside.md"), join(vault, "Projects/escape.md"));
symlinkSync(join(vault, "Projects"), join(vault, "Linked"));
utimesSync(
  join(vault, "Projects/Halcyon Labs/Cut-over.md"),
  1_765_100_000,
  1_765_100_000,
);

describe("DiskVaultFiles", () => {
  const files = new DiskVaultFiles(vault);

  test("walks the vault as os.walk did, skipping . and _ folders and linked folders", async () => {
    const found = await files.files(DetailsIndex.enters);
    expect(found.sort()).toEqual([
      "Archive/Old.md",
      "Dashboard.md",
      "Projects/Halcyon Labs/Cut-over.md",
      "Projects/escape.md",
    ]);
    expect(found.indexOf("Dashboard.md")).toBeLessThan(
      found.indexOf("Projects/Halcyon Labs/Cut-over.md"),
    );
  });

  test("finds a details page only inside the vault", async () => {
    expect(
      await files.detailsFile("Projects/Halcyon Labs/Cut-over.md"),
    ).toEqual({
      path: join(vault, "Projects/Halcyon Labs/Cut-over.md"),
      modifiedAt: new Date(1_765_100_000_000),
    });
    expect(await files.detailsFile("Projects/escape.md")).toBeNull();
    expect(await files.detailsFile("../outside.md")).toBeNull();
    expect(await files.detailsFile("Projects/missing.md")).toBeNull();
    expect(await files.detailsFile("Projects")).toBeNull();
  });

  test("reads text and times", async () => {
    expect(await files.readText(join(vault, "Dashboard.md"))).toBe(
      "# Dashboard",
    );
    expect(await files.readTextReplacing(join(vault, "Dashboard.md"))).toBe(
      "# Dashboard",
    );
    expect(
      (
        await files.modifiedAt(join(vault, "Projects/Halcyon Labs/Cut-over.md"))
      ).getTime(),
    ).toBe(1_765_100_000_000);
    await expect(files.readText(join(vault, "missing.md"))).rejects.toThrow();
  });
});
