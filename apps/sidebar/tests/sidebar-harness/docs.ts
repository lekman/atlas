import type { Page } from "playwright";

/** The document the stand-in `window.claude` stored under `path`, if any. */
export const docOf = <T>(tab: Page, path: string): Promise<T | undefined> =>
  tab.evaluate(
    (path) =>
      (window as unknown as { __docs: Map<string, unknown> }).__docs.get(
        path,
      ) as T | undefined,
    path,
  );

/** The arguments of the first call the page made to `tool`, if any. */
export const argsOf = <T>(tab: Page, tool: string): Promise<T | undefined> =>
  tab.evaluate(
    (tool) =>
      (
        (
          window as unknown as {
            __calls?: Array<{ tool: string; args?: unknown }>;
          }
        ).__calls ?? []
      ).find((c) => c.tool === tool)?.args as T | undefined,
    tool,
  );
