import type {
  AtlasEvent,
  Dataset,
  DetailsDocument,
  ItemLogEntry,
} from "@atlas/core";
import type { LightingPreference, SoundSettings, WorldId } from "@atlas/worlds";

import type { RecordedEvent } from "../../recordLog";
import type { ScriptStep } from "../../useAtlasMap";
import type { InspectorAction } from "../Inspector";

/** Compact, the sidebar pane, or full, the whole screen. */
export type AtlasMode = "compact" | "full";

/** The buttons the bar can show, top right. */
export type AtlasControl = "world" | "key" | "sound" | "expand" | "settings";

/** Every button the bar can show, in the order it shows them. */
export const allControls: readonly AtlasControl[] = [
  "world",
  "key",
  "sound",
  "expand",
  "settings",
];

/** The popover open under the bar, if any. */
export type Popover = "world" | "key" | "settings" | null;

/** What `AtlasShell` takes. */
export interface AtlasShellProps {
  /** The agents, clients and work to draw. */
  dataset: Dataset;
  /** Events to replay on a loop, for stories and demonstrations. */
  script?: ScriptStep[];
  /** Seconds between scripted events. */
  interval?: number;
  /** The world to open in. Otherwise the remembered one, or Astronomer. */
  initialWorld?: WorldId;
  /**
   * The worlds this view offers, for an app that shows only some of them.
   * Every world when left out. A remembered or initial world outside the
   * list falls back to Astronomer when the list has it, otherwise to the
   * first in it. With more than one and no world button in the bar, the
   * settings panel offers the choice.
   */
  worlds?: readonly WorldId[];
  /** Compact, the sidebar pane, unless the page opens straight to full. */
  initialMode?: AtlasMode;
  /**
   * Day, night, or follow the device. Automatic by default, so Atlas goes
   * dark when the Mac or the iPhone does.
   */
  initialLighting?: LightingPreference;
  /** Selects this record at start, for stories and deep links. */
  initialSelection?: string;
  /**
   * Details documents imported for the records. A record whose `detailsId`
   * names one shows it in the details pane.
   */
  documents?: readonly DetailsDocument[];
  /** The day the view is read on, to say how fresh a document is. Today by default. */
  today?: string;
  /** Open in Obsidian was pressed on a details document, with its path in the vault. */
  onOpenInObsidian?(sourcePath: string): void;
  /** Opens the full view zoomed in to this client, for stories and deep links. */
  initialClient?: string;
  /** Remember the chosen world, lighting and sound settings in this browser. */
  remember?: boolean;
  /** An inspector action. The app sends it to the agent; stories show a toast. */
  onAction?(action: InspectorAction, id: string): void;
  /** Called for every event the view applies. */
  onEvent?(event: AtlasEvent): void;
  /**
   * Connects the view to a live source of events, such as the server's
   * stream. It is given the function that applies an event, and returns the
   * function that disconnects.
   */
  subscribe?(fire: (event: AtlasEvent) => void): () => void;
  /**
   * Events the server logged before this view opened, so the log is full
   * from the start. Newest or oldest first; the log sorts them.
   */
  pastEvents?: readonly RecordedEvent[];
  /**
   * The moment the log counts its last 24 hours back from. The clock when
   * left out; stories fix it so recorded events stay in the log.
   */
  logNow?: Date;
  /**
   * Reads a backlog item's log from the task database, newest first. Called
   * when an item is selected, and again when the dataset is replaced, as
   * after the task database changed. Stories pass invented entries.
   */
  loadItemLog?(itemId: string): Promise<readonly ItemLogEntry[]>;
  /**
   * The buttons in the bar, for an app that offers only some. Every button
   * when left out. Without "expand", Escape no longer collapses the view.
   */
  controls?: readonly AtlasControl[];
}

/** The world, lighting and sound settings this browser remembers. */
export interface Preferences {
  world?: WorldId;
  lighting?: LightingPreference;
  sound?: Pick<SoundSettings, "volume" | "categories"> &
    Partial<Pick<SoundSettings, "enabled" | "background" | "backgroundVolume">>;
}

/** What the reader is looking at, kept for this tab so a reload comes back to it. */
export interface SavedView {
  selected?: string;
  detailsOpen?: boolean;
  /** The map point in the middle of the canvas, and the scale. */
  view?: { x: number; y: number; scale: number };
}
