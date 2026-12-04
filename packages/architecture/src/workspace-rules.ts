import { Imports } from "./imports";
import { Matrix } from "./matrix";
import { Paths } from "./paths";
import { type Finding, ROLES, type Role, type Workspace } from "./types";

/** The roles each kind of workspace may declare, by its folder. */
const KINDS: Readonly<Record<string, readonly Role[]>> = {
  packages: [
    "core",
    "domain",
    "contracts",
    "client",
    "design",
    "port",
    "adapter",
    "tooling",
  ],
  apps: ["app", "service", "tooling"],
};

/**
 * The rules about a whole workspace: it declares a role its kind allows,
 * only a design package holds React, and it depends only on what its role
 * may depend on, in its package.json and in every import.
 */
export class WorkspaceRules {
  /** A role is declared, and the kind of workspace allows it. */
  static role(workspace: Workspace): Finding[] {
    const kind = workspace.folder.split("/")[0] ?? "";
    const allowed = KINDS[kind] ?? ROLES;
    if (workspace.role && allowed.includes(workspace.role)) return [];
    return [
      {
        path: `${workspace.folder}/package.json`,
        rule: "role-declared",
        message: workspace.role
          ? `declares role ${workspace.role}, which a workspace in ${kind}/ cannot have (${allowed.join(", ")}).`
          : `declares no role; add "architecture": { "role": … } (${allowed.join(", ")}).`,
      },
    ];
  }

  /** Only a design package, or an app, holds React. */
  static react(
    workspace: Workspace,
    files: readonly string[],
    read?: (path: string) => string,
  ): Finding[] {
    if (
      !workspace.role ||
      ["design", "app", "tooling"].includes(workspace.role)
    )
      return [];
    const usesReact =
      workspace.dependencies.includes("react") ||
      files.some((f) => Paths.isCode(f) && f.endsWith(".tsx")) ||
      (read !== undefined &&
        files.some(
          (f) =>
            Paths.isCode(f) &&
            Imports.of(read(f)).some(
              (u) => Imports.packageOf(u.specifier) === "react",
            ),
        ));
    return usesReact
      ? [
          {
            path: `${workspace.folder}/package.json`,
            rule: "react-only-in-design",
            message: `is a ${workspace.role} package and holds React; views belong in a design package.`,
          },
        ]
      : [];
  }

  /**
   * Every dependency in package.json and every import of another workspace
   * is one the matrix allows. `read` gives a file's text.
   */
  static dependencies(
    workspace: Workspace,
    byName: ReadonlyMap<string, Workspace>,
    files: readonly string[],
    read: (path: string) => string,
  ): Finding[] {
    const from = workspace.role;
    if (!from || !ROLES.includes(from)) return [];
    const found: Finding[] = [];
    const judge = (
      path: string,
      name: string,
      typeOnly: boolean,
      development: boolean,
    ) => {
      const to = byName.get(name);
      if (!to?.role || to === workspace) return;
      if (Matrix.allows(from, to.role, { typeOnly, development })) return;
      found.push({
        path,
        rule: "role-dependency",
        message: `a ${from} may not depend on ${name} (${to.role}): ${Matrix.allowance(from, to.role)}.`,
      });
    };
    const manifest = `${workspace.folder}/package.json`;
    for (const name of workspace.dependencies)
      judge(manifest, name, false, false);
    for (const name of workspace.devDependencies)
      judge(manifest, name, false, true);
    for (const file of files) {
      if (!/\.tsx?$/.test(file)) continue;
      const development = Paths.isSpec(file) || Paths.isStory(file);
      for (const use of Imports.of(read(file))) {
        const name = Imports.packageOf(use.specifier);
        if (name) judge(file, name, use.typeOnly, development);
        else if (Imports.leaves(file, use.specifier, workspace.folder))
          found.push({
            path: file,
            rule: "stays-in-package",
            message: `reaches ${use.specifier} outside ${workspace.folder}; import the other workspace by its name.`,
          });
      }
    }
    return found;
  }
}
