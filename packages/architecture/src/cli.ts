#!/usr/bin/env bun
// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { Baseline } from "./baseline";
import { Biome } from "./biome";
import { ArchitectureCheck } from "./check";
import { Known } from "./known";
import { GitRepository } from "./repository";
import { SettingsFile } from "./settings";
import type { Finding, Repository, Settings } from "./types";
import { type Split, Warnings } from "./warnings";

/**
 * The command: `atlas-architecture [--changed] [--root <folder>]`. Prints one
 * line per finding and exits 1 when there is one. The Biome baseline is
 * checked against every file, so it can only shrink. A finding that
 * `architecture.json` allows as a warning is printed and does not fail.
 * `--changed` also holds every file this branch changed inside a workspace to
 * the rule.
 */
export class Cli {
  /** The findings for a repository, Biome's included, with the known counts taken off. */
  static findings(root: string, changed: boolean): Finding[] {
    return Cli.report(root, changed).failing;
  }

  /** The findings that fail the check, and those that stay warnings under the counts. */
  static report(root: string, changed: boolean): Split {
    const repository = GitRepository.load(root, { changed });
    const { settings } = repository;
    const base =
      changed && repository.changed !== null
        ? GitRepository.baseSettings(root)
        : null;
    const before = base === null ? null : SettingsFile.parse(base);
    const own = ArchitectureCheck.run({
      ...repository,
      settings: { ...settings, known: {} },
    });
    const present = new Set(repository.files);
    // A file whose warning count this branch lowered or removed is linted
    // too, so a lower count stands only when the findings are gone.
    const lowered = Warnings.lowered(
      before?.warnings ?? {},
      settings.warnings,
    ).filter((p) => present.has(p));
    const subjects = [
      ...new Set([...ArchitectureCheck.subjects(repository), ...lowered]),
    ].sort();
    const biome = Biome.run(root, subjects);
    const split = Warnings.split(
      [...own, ...biome],
      settings.warnings,
      subjects,
      (p) => present.has(p),
    );
    const found = [
      ...Known.apply(split.failing, settings.known),
      ...Baseline.check(settings.baseline, repository.files, repository.read),
    ];
    if (!changed) return { failing: found, warnings: split.warnings };
    return {
      failing: [...found, ...Cli.branch(repository, base, before)],
      warnings: split.warnings,
    };
  }

  /** The findings that compare this branch with main: no base, and counts raised against main. */
  static branch(
    repository: Repository,
    base: string | null,
    before: Settings | null,
  ): Finding[] {
    if (repository.changed === null)
      return [
        {
          path: ".",
          rule: "no-base",
          message:
            "cannot find where this branch left origin/main, so touched files are not checked; run git fetch origin main.",
        },
      ];
    if (base === null || before === null) return [];
    const { settings } = repository;
    const kept = repository.files.includes("architecture.json")
      ? "warnings" in
        (JSON.parse(repository.read("architecture.json")) as object)
      : true;
    // The branch that first adds the warning counts has nothing on main to
    // compare them with. Once main has them, the section stays, empty when
    // no warnings remain, so later branches may only lower the counts.
    const first = !("warnings" in (JSON.parse(base) as object));
    return [
      ...Known.raised(before.known, settings.known),
      // The branch that adds the baseline has nothing on main to compare.
      ...("baseline" in (JSON.parse(base) as object)
        ? Baseline.raised(before.baseline, settings.baseline)
        : []),
      ...(first ? [] : Warnings.raised(before.warnings, settings.warnings)),
      ...(kept || first
        ? []
        : [
            {
              path: "architecture.json",
              rule: "warnings-only-shrink",
              message:
                "has no warnings section; keep it, as {} once no warnings remain.",
            },
          ]),
    ];
  }

  /** One line for a finding, naming its rule so a reader can find it in the rule file. */
  static line(finding: Finding): string {
    return `${finding.path}: ${finding.message} (atlas architecture: ${finding.rule})`;
  }

  /** Runs the check for the arguments and returns the exit code. */
  static main(args: readonly string[]): number {
    const at = args.indexOf("--root");
    const root = at >= 0 && args[at + 1] ? args[at + 1]! : process.cwd();
    const { failing, warnings } = Cli.report(root, args.includes("--changed"));
    for (const f of warnings) console.warn(`warning: ${Cli.line(f)}`);
    for (const f of failing) console.error(Cli.line(f));
    if (!failing.length)
      console.log(
        `architecture: no findings${warnings.length ? `, ${warnings.length} warnings allowed by architecture.json` : ""}`,
      );
    return failing.length ? 1 : 0;
  }
}

if (import.meta.main) process.exit(Cli.main(process.argv.slice(2)));
