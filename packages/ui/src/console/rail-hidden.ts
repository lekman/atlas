import { railSections, type Section } from "./sections";

/** Where the console keeps the hidden sections, in this browser only. */
const KEY = "atlas-console-rail-hidden";

/**
 * The sections the reader hid from the menu in Settings, kept on this
 * device like the menu's order. A saved list is read leniently: a section
 * the menu no longer offers is dropped, and a list that would hide every
 * section hides none, so the menu always offers at least one.
 */
export class RailHidden {
  /** The rail sections in `saved`, once each, unless that is every section. */
  static settle(saved: unknown): Section[] {
    const hidden = Array.isArray(saved)
      ? railSections.filter((section) => saved.includes(section))
      : [];
    return hidden.length < railSections.length ? hidden : [];
  }

  /** The hidden list with `section` shown or hidden; the last shown section stays shown. */
  static set(
    hidden: readonly Section[],
    section: Section,
    show: boolean,
  ): Section[] {
    const rest = hidden.filter((s) => s !== section);
    if (show) return RailHidden.settle(rest);
    const next = [...rest, section];
    return railSections.every((s) => next.includes(s))
      ? [...hidden]
      : RailHidden.settle(next);
  }

  /** The section to open with: the remembered one if the menu shows it, else the first it shows. */
  static opening(remembered: Section, shown: readonly Section[]): Section {
    return shown.includes(remembered) ? remembered : (shown[0] ?? remembered);
  }

  /** The sections of `order` the menu shows. */
  static visible(
    order: readonly Section[],
    hidden: readonly Section[],
  ): Section[] {
    return order.filter((section) => !hidden.includes(section));
  }

  /** The sections the reader hid, or none. Storage can be blocked or hold anything. */
  static remembered(storage?: Pick<Storage, "getItem"> | null): Section[] {
    try {
      const store = storage === undefined ? globalThis.localStorage : storage;
      const raw = store?.getItem(KEY);
      return RailHidden.settle(raw ? JSON.parse(raw) : null);
    } catch (error) {
      console.warn("The menu's hidden sections could not be read", error);
      return [];
    }
  }

  /** Keeps the hidden sections. Nothing breaks when they cannot be kept. */
  static remember(
    hidden: readonly Section[],
    storage?: Pick<Storage, "setItem"> | null,
  ): void {
    try {
      const store = storage === undefined ? globalThis.localStorage : storage;
      store?.setItem(KEY, JSON.stringify(hidden));
    } catch {
      // Not kept; the choice still holds until the page closes.
    }
  }
}
