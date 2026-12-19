import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Biome } from "./biome";
import { Reformatted } from "./reformatted";
import { SettingsFile } from "./settings";
import type { Repository, Role, Workspace } from "./types";

interface Manifest {
  name?: string;
  architecture?: { role?: Role };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Git's view of the repository: its tracked files, its workspaces, and what this branch changed. */
export class GitRepository {
  /**
   * The lines a git command prints, run in the root. A git hook sets GIT_DIR
   * and friends, which would point git elsewhere; without them git finds the
   * repository from the folder.
   */
  static git(root: string, ...args: string[]): string[] {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
    );
    const run = Bun.spawnSync(["git", ...args], { cwd: root, env });
    return run.exitCode === 0
      ? run.stdout.toString().split("\n").filter(Boolean)
      : [];
  }

  /** Where this branch left main, or null when main is not there to compare with. */
  static fork(root: string, base = "origin/main"): string | null {
    return GitRepository.git(root, "merge-base", "HEAD", base)[0] ?? null;
  }

  /**
   * Files changed since the branch left main, staged or not, with deleted
   * files and files changed only in layout left out; null without a base.
   */
  static changed(root: string): string[] | null {
    const fork = GitRepository.fork(root);
    if (!fork) return null;
    const since = GitRepository.git(
      root,
      "diff",
      "--name-only",
      "--diff-filter=ACMR",
      fork,
    );
    const untracked = GitRepository.git(
      root,
      "ls-files",
      "--others",
      "--exclude-standard",
    );
    const read = (path: string) =>
      existsSync(join(root, path))
        ? readFileSync(join(root, path), "utf8")
        : null;
    const main = (path: string) => {
      const show = Bun.spawnSync(["git", "show", `${fork}:${path}`], {
        cwd: root,
      });
      return show.exitCode === 0 ? show.stdout.toString() : null;
    };
    return Reformatted.touched(
      [...new Set([...since, ...untracked])],
      main,
      read,
      (path, text) => Biome.layOut(root, path, text),
    );
  }

  /** architecture.json as it was where this branch left main, or null. */
  static baseSettings(root: string): string | null {
    const fork = GitRepository.fork(root);
    if (!fork) return null;
    const lines = GitRepository.git(root, "show", `${fork}:architecture.json`);
    return lines.length ? lines.join("\n") : null;
  }

  /** Every workspace with a package.json, as the root package.json's workspaces name them. */
  static workspaces(root: string, files: readonly string[]): Workspace[] {
    return files
      .filter((f) => /^(?:apps|packages)\/[^/]+\/package\.json$/.test(f))
      .map((f) => {
        const manifest = JSON.parse(
          readFileSync(join(root, f), "utf8"),
        ) as Manifest;
        return {
          folder: f.replace(/\/package\.json$/, ""),
          name: manifest.name ?? f,
          role: manifest.architecture?.role ?? null,
          dependencies: Object.keys({
            ...manifest.dependencies,
            ...manifest.peerDependencies,
          }),
          devDependencies: Object.keys(manifest.devDependencies ?? {}),
        };
      });
  }

  /** The whole repository as the check reads it. `changed` adds this branch's files. */
  static load(root: string, options: { changed: boolean }): Repository {
    const tracked = GitRepository.git(root, "ls-files");
    const untracked = GitRepository.git(
      root,
      "ls-files",
      "--others",
      "--exclude-standard",
    );
    const files = [...new Set([...tracked, ...untracked])].filter((f) =>
      existsSync(join(root, f)),
    );
    const settingsPath = join(root, "architecture.json");
    return {
      files,
      read: (path) => readFileSync(join(root, path), "utf8"),
      workspaces: GitRepository.workspaces(root, files),
      settings: SettingsFile.parse(
        existsSync(settingsPath) ? readFileSync(settingsPath, "utf8") : null,
      ),
      changed: options.changed ? GitRepository.changed(root) : null,
    };
  }
}
