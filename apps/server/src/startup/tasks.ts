import type { Configuration } from "../configuration";
import { createTaskCache, type TaskCache } from "../task-cache";
import { passwordFromCommand, postgresTaskSource } from "../task-database";
import { onlyClients } from "../task-source";

/** Wires the task database into the server when it is configured. */
export class TaskStartup {
  /**
   * A cache over the task database, limited to the configured clients, or
   * undefined without one. It has not read yet; the caller reads it first.
   */
  static cache(configuration: Configuration): TaskCache | undefined {
    const tasks = configuration.tasks;
    if (!tasks) return undefined;
    const source = postgresTaskSource({
      hostname: tasks.hostname,
      port: tasks.port,
      database: tasks.database,
      username: tasks.username,
      ...(tasks.passwordCommand
        ? { password: passwordFromCommand(tasks.passwordCommand) }
        : {}),
    });
    return createTaskCache({
      source: tasks.clients ? onlyClients(source, tasks.clients) : source,
      pollSeconds: tasks.pollSeconds,
    });
  }
}
