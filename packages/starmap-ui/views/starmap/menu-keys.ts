/** What a key does in an open menu: move focus to an entry, close the menu, or nothing. */
export type MenuMove = { to: number } | { close: true } | null;

/** How the keyboard moves through an open menu, as WAI-ARIA's menu pattern asks. */
export class MenuKeys {
  /**
   * The move for `key` when entry `at` of `count` has focus (-1 for none):
   * arrows wrap, Home and End go to the ends, Escape closes; Tab is left to the browser.
   */
  static move(key: string, at: number, count: number): MenuMove {
    if (key === "Escape") return { close: true };
    if (count === 0) return null;
    switch (key) {
      case "ArrowDown":
        return { to: (at + 1) % count };
      case "ArrowUp":
        return { to: (at - 1 + count) % count };
      case "Home":
        return { to: 0 };
      case "End":
        return { to: count - 1 };
      default:
        return null;
    }
  }
}
