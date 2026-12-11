import { existsSync } from "node:fs";
import { basename } from "node:path";
import { PythonText, PythonValues } from "@atlas/dashboard-host";

/** The address a settings file in the configuration folder gives. */
export interface Address {
  url: string;
  token: string;
}

/**
 * commander.json and atlas.json, read on each request as the Python host
 * read them, so an edit takes effect at once. Their errors never quote the
 * file: it holds a token.
 */
export class SettingsFiles {
  /**
   * The file's url, without slashes at its end, and its token.
   * @param missing the words when the file is not there
   */
  static async address(path: string, missing: string): Promise<Address> {
    if (!existsSync(path)) throw new Error(missing);
    const text = await Bun.file(path).text();
    let settings: unknown;
    try {
      settings = JSON.parse(text);
    } catch (error) {
      throw new Error(`${basename(path)} isn't JSON`, { cause: error });
    }
    return {
      url: PythonText.stripOf(
        PythonValues.text(PythonValues.get(settings, "url")),
        "/",
        "end",
      ),
      token: PythonValues.text(PythonValues.get(settings, "token")),
    };
  }
}
