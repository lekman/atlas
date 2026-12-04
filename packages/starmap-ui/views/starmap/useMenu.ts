import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { MenuKeys } from "./menu-keys";

/** What Tab reaches, in document order. */
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The tab stop after `from`, or before it going back, outside any open menu. */
const stopBeside = (from: HTMLElement | null, back: boolean) => {
  if (!from) return null;
  const stops = [...document.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => !el.closest('[role="menu"]') && el.getClientRects().length > 0,
  );
  const at = stops.indexOf(from);
  return stops[at + (back ? -1 : 1)] ?? from;
};

/**
 * A menu that opens below its button: whether it is open, where it sits
 * on the page, and the keys and clicks that move through it and close it.
 * Opening moves focus to the first entry; Escape and Tab close it and
 * return focus to the button; a click outside closes it.
 */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties>({});
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !button.current || !menu.current) return;
    const b = button.current.getBoundingClientRect();
    const width = menu.current.getBoundingClientRect().width;
    setPlace({ top: b.bottom + 4, left: Math.max(8, b.right - width) });
    menu.current.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    const entries = [...(menu.current?.querySelectorAll("button") ?? [])];
    const at = entries.length
      ? entries.indexOf(document.activeElement as HTMLButtonElement)
      : -1;
    // Tab closes the menu and moves on from the button, to the stop after or before it.
    if (event.key === "Tab") {
      event.preventDefault();
      setOpen(false);
      return stopBeside(button.current, event.shiftKey)?.focus();
    }
    const move = MenuKeys.move(event.key, at, entries.length);
    if (!move) return;
    event.preventDefault();
    if ("to" in move) return entries[move.to]?.focus();
    setOpen(false);
    button.current?.focus();
  };
  const toggle = () => setOpen((was) => !was);
  return { open, place, button, menu, onKey, toggle };
}
