import type { Identifiers } from "@atlas/dashboard-host";

/** New request ids from the system's random source. */
export class RandomIdentifiers implements Identifiers {
  /** A random UUID, as Python's `uuid.uuid4()` writes it. */
  uuid(): string {
    return crypto.randomUUID();
  }
}
