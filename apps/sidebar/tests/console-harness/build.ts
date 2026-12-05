import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The console shows a claimed task's agent; the sidebar's harness leaves tasks unclaimed. */
export const CLAIMED = "window.__claimed = true;";

/**
 * The built console: one file, `dist-console/console.html`, that loads no
 * script from a URL, links no file and holds no U+FFFD. Gives its text
 * and any problem.
 */
export function readBuild(): { source: string; problems: string[] } {
  const dist = join(import.meta.dirname, "..", "..", "dist-console");
  const files = readdirSync(dist);
  const problems: string[] = [];
  if (files.join() !== "console.html")
    problems.push(`the build is more than one file: ${files.join(", ")}`);
  const source = readFileSync(join(dist, "console.html"), "utf8");
  if (/<script\b[^>]*\ssrc=/i.test(source))
    problems.push("the build loads a script from a URL");
  for (const link of source.match(/<link\b[^>]*>/gi) ?? [])
    problems.push(`the build links a file: ${link}`);
  // The artifact service refuses a page holding U+FFFD, taking it for invalid UTF-8.
  const marks = source.split("�").length - 1;
  if (marks)
    problems.push(
      `the build holds ${marks} replacement character(s) U+FFFD, which the artifact service refuses`,
    );
  return { source, problems };
}
