/** Where the task database is and how to sign in. Types only. */

/** The task database's address and sign-in. */
export interface TaskDatabaseSettings {
  hostname: string;
  port: number;
  database: string;
  username: string;
  /** The password, from `ATLAS_TASKS_PASSWORD_COMMAND`. Never logged. */
  password?: () => Promise<string>;
}

/** Seconds to wait for a connection before a read counts as failed. */
export const connectionTimeoutSeconds = 5;
