import type { Commands } from "./types";

/**
 * Asks macOS about each file: "uploaded", "waiting", or "plain" for a file
 * iCloud does not handle. It runs in `osascript`, because the state is only
 * in Foundation, which Bun cannot call.
 */
const SCRIPT = `ObjC.import("Foundation");
function run(paths) {
  const read = (path, key) => {
    const value = Ref();
    $.NSURL.fileURLWithPath(path).getResourceValueForKeyError(value, key, null);
    return ObjC.unwrap(value[0]) === true;
  };
  return paths.map((path) =>
    !read(path, "NSURLIsUbiquitousItemKey") ? "plain"
      : read(path, "NSURLUbiquitousItemIsUploadedKey") ? "uploaded" : "waiting"
  ).join("\\n");
}`;

/** Whether files in a synced folder have left this machine. Being in the folder is not enough. */
export class UploadCheck {
  constructor(private readonly commands: Commands) {}

  /** True when iCloud has every file. A folder iCloud does not sync cannot be asked, and counts as sent. */
  async sent(paths: string[]): Promise<boolean> {
    if (paths.length === 0) return false;
    const output = await this.commands.run([
      ...["/usr/bin/osascript", "-l", "JavaScript", "-e", SCRIPT],
      ...paths,
    ]);
    const states = output.trim().split("\n");
    return (
      states.length === paths.length &&
      states.every((state) => state === "uploaded" || state === "plain")
    );
  }
}
