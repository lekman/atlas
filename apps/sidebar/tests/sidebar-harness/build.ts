import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The built sidebar: one file, `dist/index.html`, that loads no script from
 * a URL and links no file. Gives its text and any problem.
 */
export function readBuild(): { source: string; problems: string[] } {
  const dist = join(import.meta.dirname, "..", "..", "dist");
  const files = readdirSync(dist);
  const problems: string[] = [];
  if (files.join() !== "index.html") {
    problems.push(`the build is more than one file: ${files.join(", ")}`);
  }
  const source = readFileSync(join(dist, "index.html"), "utf8");
  if (/<script\b[^>]*\ssrc=/i.test(source)) {
    problems.push("the build loads a script from a URL");
  }
  // The fonts are bundled, so the page links nothing at all.
  for (const link of source.match(/<link\b[^>]*>/gi) ?? []) {
    problems.push(`the build links a file: ${link}`);
  }
  return { source, problems };
}
