/** Where the Jira sign-in is read from. */
export interface JiraSources {
  /** The sign-in Atlas's Settings saved, or undefined without one. Throws while the Keychain is locked. */
  saved(): Promise<unknown>;
  /** What jira.json holds. Throws when it is missing or broken. */
  file(): Promise<unknown>;
  /** Writes a line for whoever reads the log. */
  warn(line: string): void;
}

/** Chooses the sign-in for the Jira read. */
export class JiraConfiguration {
  /**
   * The saved sign-in, or else jira.json. A Keychain that cannot be read
   * does not stop a refresh that jira.json can still do; without that file
   * either, the Keychain's failure is the one to report.
   */
  static async read({ saved, file, warn }: JiraSources): Promise<unknown> {
    let locked: string | undefined;
    try {
      const found = await saved();
      if (found) return found;
    } catch (error) {
      locked = error instanceof Error ? error.message : String(error);
      warn("the Keychain could not be read, so jira.json is used");
    }
    if (locked === undefined) return file();
    try {
      return await file();
    } catch (error) {
      throw new Error(locked, { cause: error });
    }
  }
}
