import { existsSync } from "node:fs";

import type { Finding } from "./types";

/** The rule name at the end of a GritQL rule's message: `(atlas: name)` or `(architecture/name: link)`. */
const NAMED = /^\((?:atlas: ([\w-]+)|[\w-]+\/([\w-]+):[^)]*)\)\.?$/;

interface Diagnostic {
  severity?: string;
  message?: string;
  category?: string;
  location?: { path?: string; start?: { line?: number } };
}

/**
 * Biome's part of the check: the GritQL rules from `@lekman/biome-config`,
 * run over the files the rule applies to, with the root `biome.jsonc`.
 */
export class Biome {
  /** The command that lints these files, as JSON. */
  static command(binary: string, files: readonly string[]): string[] {
    return [
      binary,
      "lint",
      "--reporter=json",
      "--diagnostic-level=error",
      "--no-errors-on-unmatched",
      ...files,
    ];
  }

  /** The findings in Biome's JSON report. */
  static findings(report: string): Finding[] {
    const start = report.indexOf("{");
    if (start < 0) return [];
    const parsed = JSON.parse(report.slice(start)) as {
      diagnostics?: Diagnostic[];
    };
    return (parsed.diagnostics ?? [])
      .filter((d) => d.severity === "error")
      .map((d) => {
        const message = d.message ?? "";
        const at = message.lastIndexOf("(");
        const match = at >= 0 ? NAMED.exec(message.slice(at).trimEnd()) : null;
        const named = match ? (match[1] ?? match[2] ?? null) : null;
        const text = match
          ? `${message.slice(0, at).trimEnd().replace(/\.$/, "")}.`
          : message;
        const line = d.location?.start?.line;
        return {
          path: d.location?.path ?? "",
          rule: named ?? (d.category ?? "biome").split("/").pop() ?? "biome",
          message: `${line ? `line ${line}: ` : ""}${text}`,
        };
      });
  }

  /** The file laid out as Biome's formatter and import order would leave it, or null when Biome cannot. */
  static layOut(root: string, path: string, text: string): string | null {
    const binary = `${root}/node_modules/.bin/biome`;
    if (!existsSync(binary)) return null;
    const run = Bun.spawnSync(
      [
        binary,
        "check",
        "--write",
        "--linter-enabled=false",
        `--stdin-file-path=${path}`,
      ],
      { cwd: root, stdin: Buffer.from(text) },
    );
    return run.exitCode === 0 ? run.stdout.toString() : null;
  }

  /** Runs Biome from the repository root on the files, and returns its findings. */
  static run(root: string, files: readonly string[]): Finding[] {
    const code = files.filter((f) => /\.tsx?$/.test(f));
    if (!code.length) return [];
    const run = Bun.spawnSync(
      Biome.command(`${root}/node_modules/.bin/biome`, code),
      { cwd: root },
    );
    const report = run.stdout.toString();
    if (report.includes("{")) return Biome.findings(report);
    if (run.exitCode === 0) return [];
    return [
      {
        path: "biome.jsonc",
        rule: "biome-failed",
        message: `Biome stopped before checking: ${run.stderr.toString().trim().slice(0, 300)}`,
      },
    ];
  }
}
