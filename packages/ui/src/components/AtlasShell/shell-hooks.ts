// biome-ignore-all lint/suspicious/noShadowRestrictedNames: baseline in architecture.json
import {
  type AmbiencePlayer,
  createAmbiencePlayer,
  type SoundSettings,
  type World,
} from "@atlas/worlds";
import { useEffect, useRef, useState } from "react";

import { type AtlasMap, type LogEntry, useAtlasMap } from "../../useAtlasMap";
import type { AtlasMode, AtlasShellProps, Popover } from "./types";

/** What Escape can close, and how to close each. */
interface EscapeLayers {
  popover: Popover;
  closePopover(): void;
  mode: AtlasMode;
  selected: string | null;
  detailsOpen: boolean;
  closeDetails(): void;
  deselect(): void;
  /** Collapses the full view, or nothing when the bar has no Expand button. */
  collapse?: () => void;
}

/** The shell's small hooks: media queries, the toast, background sound, events and Escape. */
export class ShellHooks {
  /** Whether a media query matches, kept current as it changes. */
  static useMediaQuery(media: string): boolean {
    const [matches, setMatches] = useState(
      () =>
        typeof window !== "undefined" &&
        (window.matchMedia?.(media).matches ?? false),
    );
    useEffect(() => {
      const query = window.matchMedia?.(media);
      if (!query) return;
      const update = () => setMatches(query.matches);
      update();
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    }, [media]);
    return matches;
  }

  /** A short message along the bottom that clears itself after a moment. */
  static useToast(): [string | null, (toast: string | null) => void] {
    const [toast, setToast] = useState<string | null>(null);
    useEffect(() => {
      if (!toast) return;
      const timer = window.setTimeout(() => setToast(null), 2200);
      return () => window.clearTimeout(timer);
    }, [toast]);
    return [toast, setToast];
  }

  /**
   * The background plays while sound is on and a background is chosen. A
   * browser holds audio back until the first click or tap after a load, so
   * the first gesture asks again.
   */
  static useAmbience(sound: SoundSettings): void {
    const ambience = useRef<AmbiencePlayer | null>(null);
    useEffect(() => {
      ambience.current ??= createAmbiencePlayer();
      const player = ambience.current;
      const apply = () =>
        sound.enabled && sound.background !== "off"
          ? player.play(sound.background, sound.backgroundVolume)
          : player.stop();
      apply();
      window.addEventListener("pointerdown", apply, { once: true });
      window.addEventListener("keydown", apply, { once: true });
      return () => {
        window.removeEventListener("pointerdown", apply);
        window.removeEventListener("keydown", apply);
      };
    }, [sound.enabled, sound.background, sound.backgroundVolume]);
    useEffect(() => () => ambience.current?.stop(), []);
  }

  /** The live map for the shell's dataset and world, connected to its events. */
  static useMap(
    props: AtlasShellProps,
    world: World,
    sound: SoundSettings,
  ): AtlasMap {
    const map = useAtlasMap({
      dataset: props.dataset,
      world,
      sound,
      ...(props.script ? { script: props.script } : {}),
      ...(props.interval ? { interval: props.interval } : {}),
    });
    ShellHooks.useEvents(map, props.subscribe, props.onEvent);
    return map;
  }

  /**
   * Connects the map to a live source of events, and reports each event its
   * log gains once, oldest first.
   */
  static useEvents(
    map: Pick<AtlasMap, "log" | "fire">,
    subscribe: AtlasShellProps["subscribe"],
    onEvent: AtlasShellProps["onEvent"],
  ): void {
    const { fire, log } = map;
    useEffect(() => subscribe?.(fire), [subscribe, fire]);
    const reported = useRef(0);
    useEffect(() => {
      const fresh = ShellHooks.unreported(log, reported.current);
      const newest = fresh.at(-1);
      if (!newest) return;
      reported.current = newest.id;
      for (const entry of fresh) onEvent?.(entry.event);
    }, [log, onEvent]);
  }

  /**
   * The entries of a newest-first log after the one last reported, oldest
   * first. Two events applied in one render both count.
   */
  static unreported(log: readonly LogEntry[], reported: number): LogEntry[] {
    return log.filter((entry) => entry.id > reported).reverse();
  }

  /**
   * Escape steps back one layer at a time: a popover, then the details
   * pane, then the selection, then the full view.
   */
  static useEscape(layers: EscapeLayers): void {
    const { popover, selected, detailsOpen, mode } = layers;
    useEffect(() => {
      const escape = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        if (popover) layers.closePopover();
        else if (mode === "full" && selected && detailsOpen)
          layers.closeDetails();
        else if (mode === "full" && selected) layers.deselect();
        else if (mode === "full") layers.collapse?.();
      };
      window.addEventListener("keydown", escape);
      return () => window.removeEventListener("keydown", escape);
    }, [popover, selected, detailsOpen, mode]);
  }
}
