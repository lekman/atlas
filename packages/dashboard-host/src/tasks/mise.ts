import type { MiseLookup } from "./types";

/** dashboard_mcp.py's `mise_path` and `uv_exec`: how the Refresh runs sync_events.py with uv's Python. */
export class Mise {
  /**
   * Where mise is besides PATH: its own installer's place, then Homebrew's.
   * A host started by an app gets no login PATH, so these come after the PATH lookup.
   */
  static places(home: string): string[] {
    return [
      `${home}/.local/bin/mise`,
      "/opt/homebrew/bin/mise",
      "/usr/local/bin/mise",
    ];
  }

  /** mise as an absolute path: on PATH, else the first known place that holds it. */
  static path(lookup: MiseLookup): string {
    const found =
      lookup.which("mise") ||
      Mise.places(lookup.home).find((place) => lookup.exists(place));
    if (!found)
      throw new Error("mise not found; install it, or put it in ~/.local/bin");
    // The sync runs in a temporary folder, so a relative PATH entry must not stay relative.
    return Mise.absolute(found, lookup.workingFolder());
  }

  /** The command that runs a sync script with uv and the calendar packages, through mise. */
  static uvExec(mise: string): string[] {
    return [
      mise,
      "exec",
      "uv@0.11.28",
      "--",
      "uv",
      "run",
      "--no-project",
      "--with",
      "icalendar",
      "--with",
      "recurring-ical-events",
      "python",
    ];
  }

  /** `os.path.abspath`: joined to the working folder and normalised. */
  static absolute(path: string, workingFolder: string): string {
    const joined = path.startsWith("/") ? path : `${workingFolder}/${path}`;
    const parts: string[] = [];
    for (const part of joined.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    const lead =
      joined.startsWith("//") && !joined.startsWith("///") ? "//" : "/";
    return lead + parts.join("/");
  }
}
