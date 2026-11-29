import type { Finding } from "./types";

interface Diagnostic {
  severity?: string;
  message?: string;
  category?: string;
  location?: { path?: string; start?: { line?: number } };
}

/**
 * Biome's part of the check: its GritQL rules in `rules/` and its function
 * length rule, run over the files the rule applies to, with the root
 * `biome.json`.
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
        const at = message.lastIndexOf("(atlas: ");
        const close = at >= 0 ? message.indexOf(")", at) : -1;
        const named =
          close > at && at >= 0 ? message.slice(at + 8, close) : null;
        const text = named ? `${message.slice(0, at).trimEnd()}.` : message;
        const line = d.location?.start?.line;
        return {
          path: d.location?.path ?? "",
          rule: named ?? (d.category ?? "biome").split("/").pop() ?? "biome",
          message: `${line ? `line ${line}: ` : ""}${text}`,
        };
      });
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
        path: "biome.json",
        rule: "biome-failed",
        message: `Biome stopped before checking: ${run.stderr.toString().trim().slice(0, 300)}`,
      },
    ];
  }
}
