import { join } from "node:path";

/** Serves the service worker that keeps offline copies, built for the browser once. */
export class OfflineScript {
  static readonly path = "/offline.js";

  /**
   * The script that starts the worker. The first visit loads the page before
   * the worker runs, so once it does, the page and the documents it has read
   * are asked for again, through the worker. A page in a frame or a browser
   * without workers goes on without it.
   */
  static readonly tag = `<script>{
      const worker = navigator.serviceWorker;
      const warn = (error) => console.warn("No offline copies", error);
      const keepFirstVisit = () => {
        const read = performance.getEntriesByType("resource").map(({ name }) => name);
        const documents = read.filter((name) => name.includes("/api/sidebar/doc"));
        for (const url of new Set([location.href, ...documents])) fetch(url).catch(warn);
      };
      if (worker && !worker.controller)
        worker.addEventListener("controllerchange", keepFirstVisit, { once: true });
      worker?.register("${OfflineScript.path}").catch(warn);
    }</script>`;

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
