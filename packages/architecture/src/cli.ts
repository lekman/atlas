#!/usr/bin/env bun
import { Biome } from "./biome";
import { ArchitectureCheck } from "./check";
import { Known } from "./known";
import { GitRepository } from "./repository";
import { SettingsFile } from "./settings";
import type { Finding } from "./types";
import { type Split, Warnings } from "./warnings";

/**
 * The command: `atlas-architecture [--changed] [--root <folder>]`. Prints one
 * line per finding and exits 1 when there is one. A finding that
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
    const own = ArchitectureCheck.run({
      ...repository,
      settings: { ...settings, known: {} },
    });
    const subjects = ArchitectureCheck.subjects(repository);
    const biome = Biome.run(root, subjects);
    const present = new Set(repository.files);
    const split = Warnings.split(
      [...own, ...biome],
      settings.warnings,
      subjects,
      (p) => present.has(p),
    );
    const found = Known.apply(split.failing, settings.known);
    if (!changed) return { failing: found, warnings: split.warnings };
    if (repository.changed === null)
      return {
        failing: [
          ...found,
          {
            path: ".",
            rule: "no-base",
            message:
              "cannot find where this branch left origin/main, so touched files are not checked; run git fetch origin main.",
          },
        ],
        warnings: split.warnings,
      };
    const base = GitRepository.baseSettings(root);
    const before = base === null ? null : SettingsFile.parse(base);
    // The branch that first adds the warning counts has nothing on main to
    // compare them with; every later branch may only lower them.
    const firstWarnings =
      base !== null && !("warnings" in (JSON.parse(base) as object));
    return {
      failing: [
        ...found,
        ...(before === null
          ? []
          : [
              ...Known.raised(before.known, settings.known),
              ...(firstWarnings
                ? []
                : Warnings.raised(before.warnings, settings.warnings)),
            ]),
      ],
      warnings: split.warnings,
    };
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
