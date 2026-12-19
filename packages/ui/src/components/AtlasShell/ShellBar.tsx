// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { World } from "@atlas/worlds";
import type { ReactNode } from "react";

import type { AtlasControl, AtlasMode, Popover } from "./types";

/** What the bar along the top takes. */
export interface ShellBarProps {
  world: World;
  /** The buttons to show. */
  controls: readonly AtlasControl[];
  /** The popover open now, so its button reads as expanded. */
  popover: Popover;
  /** Whether sound is on. */
  soundOn: boolean;
  mode: AtlasMode;
  /** A popover button was pressed. */
  onToggle(which: Exclude<Popover, null>): void;
  /** The sound button was pressed. */
  onSound(): void;
  /** Expand or Collapse was pressed. */
  onExpand(): void;
}

/** One of the bar's buttons that opens a popover. */
function PopoverButton(props: {
  label: string;
  expanded: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="atlas-icon-button"
      aria-label={props.label}
      aria-expanded={props.expanded}
      onClick={props.onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {props.children}
      </svg>
    </button>
  );
}

/** The bar along the top: the world's name, then the buttons the app offers. */
export function ShellBar(props: ShellBarProps) {
  const { world, popover, soundOn, mode } = props;
  const offers = (control: AtlasControl) => props.controls.includes(control);
  return (
    <header className="atlas-bar">
      <p className="atlas-brand">
        Atlas <span>{world.name}</span>
      </p>
      {offers("world") && (
        <PopoverButton
          label="Choose a world"
          expanded={popover === "world"}
          onClick={() => props.onToggle("world")}
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
        </PopoverButton>
      )}
      {offers("key") && (
        <PopoverButton
          label="Key"
          expanded={popover === "key"}
          onClick={() => props.onToggle("key")}
        >
          <path d="M4 6h16M4 12h16M4 18h10" />
        </PopoverButton>
      )}
      {offers("sound") && (
        <button
          type="button"
          className="atlas-icon-button"
          aria-label="Sound"
          aria-pressed={soundOn}
          title={soundOn ? "Turn sound off" : "Turn sound on"}
          onClick={props.onSound}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            {soundOn ? (
              <path d="M17 9c1.5 1.5 1.5 4.5 0 6" />
            ) : (
              <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />
            )}
          </svg>
        </button>
      )}
      {offers("expand") && (
        <button
          type="button"
          className="atlas-icon-button atlas-expand"
          onClick={props.onExpand}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={
                mode === "full"
                  ? "M4 14h6v6M20 10h-6V4M10 14l-7 7M14 10l7-7"
                  : "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"
              }
            />
          </svg>
          {mode === "full" ? "Collapse" : "Expand"}
        </button>
      )}
      {offers("settings") && (
        <PopoverButton
          label="Settings"
          expanded={popover === "settings"}
          onClick={() => props.onToggle("settings")}
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
        </PopoverButton>
      )}
    </header>
  );
}
