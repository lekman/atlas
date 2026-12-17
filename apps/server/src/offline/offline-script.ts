import { join } from "node:path";

/** Serves the service worker that keeps offline copies, built for the browser once. */
export class OfflineScript {
  static readonly path = "/offline.js";

  /** The tag that starts the worker. A page in a frame or a browser without workers goes on without it. */
  static readonly tag = `<script>navigator.serviceWorker?.register("${OfflineScript.path}").catch((error) => console.warn("No offline copies", error));</script>`;

  static #built: Promise<string> | undefined;

  /** Answers the script's route. */
  static async serve(): Promise<Response> {
    OfflineScript.#built ??= OfflineScript.#build();
    return new Response(await OfflineScript.#built, {
      headers: {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "no-cache",
        "x-content-type-options": "nosniff",
      },
    });
  }

  static async #build(): Promise<string> {
    const { outputs } = await Bun.build({
      entrypoints: [join(import.meta.dir, "main.ts")],
      target: "browser",
      minify: true,
    });
    const [script] = outputs;
    if (!script) throw new Error("the offline script did not build");
    return script.text();
  }
}
