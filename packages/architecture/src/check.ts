import { FileRules } from "./file-rules";
import { Known } from "./known";
import { Paths } from "./paths";
import type { Finding, Repository } from "./types";
import { WorkspaceRules } from "./workspace-rules";

/**
 * The whole check: the workspace rules for every workspace, the file rules
 * for the adopted folders and every changed file, and the known counts taken
 * off at the end.
 */
export class ArchitectureCheck {
  /** The files the file rules apply to: in an adopted folder, or changed on this branch inside a workspace. */
  static subjects(repository: Repository): string[] {
    const inWorkspace = (f: string) =>
      repository.workspaces.some((w) => f.startsWith(`${w.folder}/`));
    const adopted = repository.files.filter((f) =>
      repository.settings.adopted.some((glob) => Paths.matches(f, glob)),
    );
    const changed = (repository.changed ?? []).filter(
      (f) => inWorkspace(f) && repository.files.includes(f),
    );
    return [...new Set([...adopted, ...changed])].filter(Paths.isCode).sort();
  }

  /** Every finding that is not a known one. */
  static run(repository: Repository): Finding[] {
    const present = new Set(repository.files);
    const byName = new Map(repository.workspaces.map((w) => [w.name, w]));
    const findings: Finding[] = [];
    for (const workspace of repository.workspaces) {
      const files = repository.files.filter((f) =>
        f.startsWith(`${workspace.folder}/`),
      );
      findings.push(
        ...WorkspaceRules.role(workspace),
        ...WorkspaceRules.react(workspace, files, repository.read),
        ...WorkspaceRules.dependencies(
          workspace,
          byName,
          files,
          repository.read,
        ),
      );
    }
    for (const file of ArchitectureCheck.subjects(repository))
      findings.push(
        ...FileRules.check(file, repository.read(file), (p) => present.has(p)),
      );
    return Known.apply(findings, repository.settings.known);
  }
}
