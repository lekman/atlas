#!/usr/bin/env bun
import { Biome } from "./biome";
import { ArchitectureCheck } from "./check";
import { Known } from "./known";
import { GitRepository } from "./repository";
import { SettingsFile } from "./settings";
import type { Finding } from "./types";

/**
 * The command: `atlas-architecture [--changed] [--root <folder>]`. Prints one
 * line per finding and exits 1 when there is one. `--changed` also holds every
 * file this branch changed inside a workspace to the rule.
 */
export class Cli {
  /** The findings for a repository, Biome's included, with the known counts taken off. */
  static findings(root: string, changed: boolean): Finding[] {
    const repository = GitRepository.load(root, { changed });
    const own = ArchitectureCheck.run({
      ...repository,
      settings: { ...repository.settings, known: {} },
    });
    const biome = Biome.run(root, ArchitectureCheck.subjects(repository));
    const found = Known.apply([...own, ...biome], repository.settings.known);
    if (!changed) return found;
    if (repository.changed === null)
      return [
        ...found,
        {
          path: ".",
          rule: "no-base",
          message:
            "cannot find where this branch left origin/main, so touched files are not checked; run git fetch origin main.",
        },
      ];
    const base = GitRepository.baseSettings(root);
    return [
      ...found,
      ...(base === null
        ? []
        : Known.raised(
            SettingsFile.parse(base).known,
            repository.settings.known,
          )),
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
    const found = Cli.findings(root, args.includes("--changed"));
    for (const f of found) console.error(Cli.line(f));
    if (!found.length) console.log("architecture: no findings");
    return found.length ? 1 : 0;
  }
}

if (import.meta.main) process.exit(Cli.main(process.argv.slice(2)));
