import { railSections, type Section } from "./sections";

/** Where the console keeps the menu's order, in this browser only. */
const KEY = "atlas-console-rail-order";

/**
 * The order of the sections in the menu, as the reader set it in
 * Settings. It is kept on this device, like the menu's edge. A saved
 * order is read leniently: a section the menu no longer offers is
 * dropped, a repeat is dropped, and a section added since is put at the
 * end, so the menu always offers every section exactly once.
 */
export class RailOrder {
  /** Every rail section once, in the saved order, any missing ones after. */
  static settle(saved: unknown): Section[] {
    const kept = Array.isArray(saved)
      ? railSections.filter((section) => saved.includes(section))
      : [];
    const ordered = kept.sort(
      (a, b) =>
        (saved as unknown[]).indexOf(a) - (saved as unknown[]).indexOf(b),
    );
    return [...ordered, ...railSections.filter((s) => !ordered.includes(s))];
  }

  /** The order with `section` moved one place up (-1) or down (1); unchanged at either end. */
  static move(
    order: readonly Section[],
    section: Section,
    by: -1 | 1,
  ): Section[] {
    const from = order.indexOf(section);
    const to = from + by;
    if (from < 0 || to < 0 || to >= order.length) return [...order];
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, section);
    return next;
  }

  /** Whether the order is the menu's own, so Reset has nothing to do. */
  static isDefault(order: readonly Section[]): boolean {
    return order.every((section, i) => section === railSections[i]);
  }

  /** The order the reader kept, or the menu's own. Storage can be blocked or hold anything. */
  static remembered(storage?: Pick<Storage, "getItem"> | null): Section[] {
    try {
      const store = storage === undefined ? globalThis.localStorage : storage;
      const raw = store?.getItem(KEY);
      return RailOrder.settle(raw ? JSON.parse(raw) : null);
    } catch {
      return [...railSections];
    }
  }

  /** Keeps the reader's order. Nothing breaks when it cannot be kept. */
  static remember(
    order: readonly Section[],
    storage?: Pick<Storage, "setItem"> | null,
  ): void {
    try {
      const store = storage === undefined ? globalThis.localStorage : storage;
      store?.setItem(KEY, JSON.stringify(order));
    } catch {
      // Not kept; the order still holds until the page closes.
    }
  }
}
