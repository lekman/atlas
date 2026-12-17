/** The task database: a Postgres that runs in a container on this machine. */
export interface TasksDatabase {
  container: string;
  database: string;
  user: string;
}

/** Where the encrypted daily copy goes, and the keys that close and open it. */
export interface Offsite {
  folder: string;
  /** The age public key each copy is encrypted to. */
  recipient: string;
  /** Prints the age private key, which only the restore test needs. */
  identityCommand: string[];
}

/** What one run of the backup works with. */
export interface BackupSettings {
  atlasDatabase: string;
  folder: string;
  tasks?: TasksDatabase;
  offsite?: Offsite;
  docker: string;
  age: string;
}

/** The number of rows in each table, by table name. */
export type RowCounts = Record<string, number>;

/** What a snapshot held when it was made, kept beside it as `manifest.json`. */
export interface Manifest {
  takenAt: string;
  atlas: RowCounts;
  tasks?: RowCounts;
}

/** The last good time of each step, and what failed in the last run. */
export interface BackupStatus {
  snapshotAt?: string;
  /** When a run first saw that the day's copy had left this machine. */
  offsiteAt?: string;
  /** The last restore test that worked. Empty after one that failed, until one works again. */
  restoreTestedAt?: string;
  /** Whether a copy outside this machine is set up at all. */
  offsite?: boolean;
  /** Each step that failed in the last run, with its reason. */
  failures: string[];
  ranAt?: string;
}

/** How one command gets its input and gives its output. */
export interface CommandOptions {
  /** A file, or text, for standard input. */
  input?: { file: string } | { text: string };
  /** A file that takes standard output. Without it the text is returned. */
  outputFile?: string;
}

/** Runs one command, and throws when it exits with anything but 0. */
export interface Commands {
  run(command: string[], options?: CommandOptions): Promise<string>;
}
/** The file names inside a snapshot. An off-site file adds `.age`. */
export const FILES = {
  atlas: "atlas.db",
  tasks: "tasks.dump",
  manifest: "manifest.json",
} as const;
