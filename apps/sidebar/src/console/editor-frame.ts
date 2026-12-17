import { ConsoleStorage } from "./console-storage";

/** The part of the browser's window the frame uses, so a spec can stand in for it. */
export interface FramedPage {
  location: { hash: string; ancestorOrigins?: ArrayLike<string> };
  parent: { postMessage(message: unknown, target: string): void };
  document: Pick<Document, "addEventListener">;
}

/**
 * What the console does when the Atlas extension shows it in VS Code. The
 * extension frames the page the server serves. VS Code lets no framed page
 * open a window, so a link would do nothing; here it is handed to the
 * extension, which opens it in the browser. It also tells the extension that
 * the page is there, so the extension can say when it is not.
 */
export class EditorFrame {
  /** Starts it, on a page whose direct parent is a VS Code webview. Anywhere else it does nothing. */
  static start(
    page: FramedPage,
    storage?: Parameters<typeof ConsoleStorage.keepText>[2],
  ): void {
    const parent = page.location.ancestorOrigins?.[0];
    if (!parent?.startsWith("vscode-webview://")) return;
    const client = EditorFrame.#client(page.location.hash);
    if (client) ConsoleStorage.keepText(ConsoleStorage.SCOPE, client, storage);
    // Its parent origin is no address `postMessage` takes, but is known to be VS Code.
    const tell = (message: object) => page.parent.postMessage(message, "*");
    tell({ type: "atlas:ready" });
    const open = (event: MouseEvent) => {
      const link = EditorFrame.#link(event);
      if (!link) return;
      event.preventDefault();
      tell({ type: "atlas:open", url: link });
    };
    page.document.addEventListener("click", open);
    // The middle button opens a link too. The right one shows a menu, so it is left alone.
    page.document.addEventListener("auxclick", (event) => {
      if (event.button === 1) open(event);
    });
  }

  /** The client the extension names in the address: the one that owns the open repository. */
  static #client(hash: string): string | undefined {
    const client = new URLSearchParams(hash.slice(1)).get("client");
    return client && /^[a-z0-9]{1,40}$/.test(client) ? client : undefined;
  }

  /** The web address of a clicked link that opens a new window. */
  static #link(event: Event): string | undefined {
    const { target } = event;
    if (event.defaultPrevented || !target || !("closest" in target)) return;
    const link = (target as Element).closest<HTMLAnchorElement>(
      'a[target="_blank"]',
    );
    return link && /^https?:/.test(link.href) ? link.href : undefined;
  }
}
