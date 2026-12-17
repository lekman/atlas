import type { Configuration } from "../configuration";
import { sidebarPageFile } from "../sidebar-routes";

/** The pages the server reads from built files: the sidebar and the console. */
export class PageStartup {
  /** The API's options for each page whose file is set. */
  static options(
    {
      sidebarFile,
      consoleFile,
    }: Pick<Configuration, "sidebarFile" | "consoleFile">,
    connectors: string[] = [],
  ) {
    return {
      ...(sidebarFile
        ? { sidebarPage: sidebarPageFile(sidebarFile, connectors) }
        : {}),
      ...(consoleFile
        ? { consolePage: sidebarPageFile(consoleFile, connectors) }
        : {}),
    };
  }
}
