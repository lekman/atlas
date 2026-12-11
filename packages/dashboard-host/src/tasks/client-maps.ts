import type { ClientMaps } from "../core/types";
import { PythonData } from "./python-data";

/** host_config.py's shaping of clients.json. */
export class ClientMapsShape {
  /**
   * The three maps from clients.json's parsed text ({} when there is no
   * file): every key and value as text, headings in lower case,
   * and "other" named "Other" unless the file names it.
   */
  static of(raw: unknown): ClientMaps {
    const map = (key: string) =>
      Object.fromEntries(
        PythonData.entries(PythonData.or(PythonData.get(raw, key), {})).map(
          ([name, value]) => [name, PythonData.str(value)],
        ),
      );
    const headings = Object.fromEntries(
      Object.entries(map("headings")).map(([name, value]) => [
        name.toLowerCase(),
        value,
      ]),
    );
    const names = map("names");
    if (!Object.hasOwn(names, "other")) names.other = "Other";
    return { headings, names, githubOrgs: map("githubOrgs") };
  }
}
