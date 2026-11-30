import type { Dataset } from "@atlas/core";
import {
  type CaptionFrame,
  DETAIL_LEVELS,
  type StarMapSettings,
} from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import { useContext, useEffect, useRef, useState } from "react";

import { StarMapCompanies, StarMapDesigns } from "../designs";
import { CaptionBanner } from "../CaptionBanner";
import { LabelOverlay } from "../LabelOverlay";
import { LabelPlaces, type PlacedLabel } from "../labels";
import { type Live, LiveEngine } from "../live";
import { CanvasFit } from "../fit";
import { type FrameReading, FrameMeter } from "../meter";
import { Motion } from "../motion";
import { StarMapCanvas } from "../StarMapCanvas";
import { StarMapScenes } from "../scenes";

/** Props of the Star Map's canvas. */
export type StarMapViewProps = Readonly<{
  /** Atlas's dataset, read again and again; status changes between readings move the ships. */
  dataset: Dataset;
  /** The world's status colours. */
  palette: StatusPalette;
  /** The reader's settings: view, camera, scope, detail and pace. */
  settings: StarMapSettings;
  /** Called with the ship the reader clicked. */
  onPick?(shipId: string): void;
  /** Called when no renderer can draw here, such as a browser with WebGL turned off. */
  onUnavailable?(): void;
  /** Called once a second with how fast and evenly this device drew. */
  onMeter?(reading: FrameReading): void;
  /** Moves the centre announcement to the top, out of the way of Beams. */
  captionRaised?: boolean;
  /** The accessible name of the picture. */
  label?: string;
}>;

/** What shows over the canvas this frame: the placed labels and the centre caption. */
type Overlay = { labels: PlacedLabel[]; caption: CaptionFrame | null };

/**
 * The Star Map: a canvas that runs the engine on Atlas's data and hands each
 * frame to the app's renderer. A new reading moves ships by its status
 * changes, or lays the galaxy out again when its shape changed.
 */
export function StarMapView(props: StarMapViewProps) {
  const { dataset, palette, settings, onPick, onUnavailable } = props;
  const makeScene = useContext(StarMapScenes);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Live | null>(null);
  const scene = useRef<ReturnType<typeof makeScene>>(null);
  const designs = useContext(StarMapDesigns);
  const companies = useContext(StarMapCompanies);
  const [overlay, setOverlay] = useState<Overlay>({
    labels: [],
    caption: null,
  });
  // The latest callbacks, so new ones keep the scene.
  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;
  const metered = useRef(props.onMeter);
  metered.current = props.onMeter;

  useEffect(() => {
    if (!canvas.current) return;
    const made = makeScene(canvas.current);
    scene.current = made;
    if (!made) return void unavailable.current?.();
    let last = performance.now();
    let request = 0;
    const meter = new FrameMeter();
    let size = { width: 0, height: 0, ratio: 1 };
    const tick = (at: number) => {
      const state = live.current;
      if (state) {
        state.now += ((at - last) / 1000) * state.engine.settings.pace;
        const box = canvas.current!.getBoundingClientRect();
        const frame = state.engine.frame(
          state.now,
          box.width / Math.max(1, box.height),
          Motion.reduced(),
        );
        made.draw(frame);
        const labels = LabelPlaces.place(frame.labels, (p) => made.project(p));
        setOverlay({ labels, caption: frame.caption });
        const cap = DETAIL_LEVELS[state.engine.settings.detail].pixelRatio;
        const reading = meter.tick(at, {
          ...size,
          ratio: Math.min(size.ratio, cap),
        });
        if (reading) metered.current?.(reading);
      }
      last = at;
      request = requestAnimationFrame(tick);
    };
    const stopFit = CanvasFit.observe(canvas.current, (w, h, ratio) => {
      size = { width: w, height: h, ratio };
      made.resize(w, h, ratio);
    });
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      stopFit();
      made.dispose();
      scene.current = null;
      live.current = null;
    };
  }, [makeScene]);

  useEffect(() => {
    const made = scene.current;
    if (!made) return;
    const next = LiveEngine.next(live.current, dataset, {
      settings,
      designs,
      companies,
    });
    if (next.rebuilt) made.setGalaxy(next.live.engine.galaxy);
    live.current = next.live;
  }, [dataset, settings, designs, companies]);

  useEffect(() => {
    scene.current?.setPalette(palette);
  }, [palette]);

  useEffect(() => {
    if (live.current) live.current.engine.settings = settings;
    scene.current?.setDetail(DETAIL_LEVELS[settings.detail]);
  }, [settings]);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <StarMapCanvas
        canvasRef={canvas}
        label={props.label ?? "Star map of agents and their work"}
        onPoint={(x, y) => {
          const ship = scene.current?.pick(x, y);
          if (ship) onPick?.(ship);
        }}
      />
      <LabelOverlay labels={overlay.labels} />
      <CaptionBanner frame={overlay.caption} raised={props.captionRaised} />
    </div>
  );
}
