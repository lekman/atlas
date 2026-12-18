import type { AtlasEvent, Dataset } from "@atlas/core";
import type { CaptionFrame, StarMapSettings } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";

import type { PlacedLabel } from "../labels";
import type { FrameReading } from "../meter";

/** One Atlas event as the map receives it: its place in the log, when the server took it, and the event. */
export interface MapEvent {
  sequence: number;
  receivedAt: string;
  event: AtlasEvent;
}

/** Props of the Star Map's canvas. */
export type StarMapViewProps = Readonly<{
  /** Atlas's dataset, read again and again; status changes between readings move the ships. */
  dataset: Dataset;
  /** The world's status colours. */
  palette: StatusPalette;
  /** The reader's settings: view, camera, scope, detail and pace. */
  settings: StarMapSettings;
  /** Called each time the reader moves the view with the mouse, fingers or wheel. */
  onMove?(): void;
  /** Called when the galaxy is laid out again, as when agents or clients come or go. */
  onRelayout?(): void;
  /** Called when no renderer can draw here, such as a browser with WebGL turned off. */
  onUnavailable?(): void;
  /** Called once a second with how fast and evenly this device drew. */
  onMeter?(reading: FrameReading): void;
  /** Moves the centre announcement to the top, out of the way of Beams. */
  captionRaised?: boolean;
  /** The accessible name of the picture. */
  label?: string;
  /** Atlas's events as they arrive, oldest first: each one is drawn once, as a beam or a ship's move. */
  events?: readonly MapEvent[];
}>;

/** What shows over the canvas this frame: the placed labels and the centre caption. */
export type Overlay = { labels: PlacedLabel[]; caption: CaptionFrame | null };
