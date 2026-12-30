/**
 * The keys a new account folder needs from `~/.claude.json` so Claude Code
 * starts past its first-run screens: onboarding done, how it was installed
 * and updates, the settings migrations already run, and which project
 * folders were trusted. Only these keys are carried. Nothing bound to an
 * account or a machine is: the sign-in, user and machine ids, and caches.
 */

type Json = Record<string, unknown>;

/** Top-level keys carried as they are. */
const CARRIED = [
  "hasCompletedOnboarding",
  "lastOnboardingVersion",
  "installMethod",
  "autoUpdates",
  "autoUpdatesProtectedForNative",
  "migrationVersion",
] as const;

/** A settings migration Claude Code has already run, such as `sonnet45MigrationComplete`. */
const MIGRATION = /^[A-Za-z0-9]+MigrationComplete$/;

/** The answers a project folder keeps about trust, carried for each project. */
const TRUST = [
  "hasTrustDialogAccepted",
  "hasClaudeMdExternalIncludesApproved",
  "hasClaudeMdExternalIncludesWarningShown",
] as const;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Copies the first-run keys from the home file into a folder's own file. */
export class OnboardingKeys {
  /**
   * The folder's file with the carried keys added where it has none of its
   * own, and how many were added. A key the folder already has is kept.
   */
  static carry(
    folderFile: Json,
    homeFile: Json | null,
  ): { file: Json; carried: number } {
    if (!homeFile) return { file: folderFile, carried: 0 };
    const file: Json = { ...folderFile };
    let carried = 0;
    for (const key of Object.keys(homeFile))
      if (
        (CARRIED.includes(key as (typeof CARRIED)[number]) ||
          MIGRATION.test(key)) &&
        !(key in file)
      ) {
        file[key] = homeFile[key];
        carried++;
      }
    const trusted = OnboardingKeys.trust(file.projects, homeFile.projects);
    if (trusted.carried) {
      file.projects = trusted.projects;
      carried += trusted.carried;
    }
    return { file, carried };
  }

  /** Each home project's trust answers, added to the folder's projects where missing. */
  static trust(
    own: unknown,
    home: unknown,
  ): { projects: Json; carried: number } {
    const projects: Json = isObject(own) ? { ...own } : {};
    let carried = 0;
    if (!isObject(home)) return { projects, carried };
    for (const [path, project] of Object.entries(home)) {
      if (!isObject(project)) continue;
      const answers = TRUST.filter((key) => project[key] === true);
      if (!answers.length) continue;
      const mine = isObject(projects[path]) ? { ...projects[path] } : {};
      for (const key of answers)
        if (!(key in mine)) {
          mine[key] = true;
          carried++;
        }
      projects[path] = mine;
    }
    return { projects, carried };
  }
}
