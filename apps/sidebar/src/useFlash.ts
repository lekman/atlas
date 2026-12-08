import { useEffect, useState } from "react";

/** How long a flashed row stays marked, in milliseconds. */
const FLASH_MS = 1600;

/**
 * Scrolls to a worklist task's row and flashes it once it renders. Gives
 * the function that asks for it, by the task's ref; null asks for nothing.
 */
export function useFlash(): (ref: string | null) => void {
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    if (!flash) return;
    const row = document.querySelector<HTMLElement>(
      `.task[data-ref="${CSS.escape(flash)}"]`,
    );
    row?.scrollIntoView({ block: "center", behavior: "smooth" });
    row?.classList.add("flash");
    const timer = setTimeout(() => {
      row?.classList.remove("flash");
      setFlash(null);
    }, FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);
  return setFlash;
}
