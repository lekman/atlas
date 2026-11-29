import type { Dataset } from "@atlas/core";
import {
  DatasetChanges,
  DETAIL_LEVELS,
  type StarMapSettings,
  StarMapEngine,
} from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import { useContext, useEffect, useRef, useState } from "react";

import { StarMapCompanies, StarMapDesigns } from "../designs";
import { LabelOverlay } from "../LabelOverlay";
import { LabelPlaces, type PlacedLabel } from "../labels";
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
  /** The accessible name of the picture. */
  label?: string;
}>;

const reducedMotion = () =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** The running engine, the reading it was last given, and the time it has reached. */
type Live = { engine: StarMapEngine; dataset: Dataset; now: number };

/**
 * The Star Map: a canvas that runs the engine on Atlas's data and hands each
 * frame to the app's renderer. A new reading moves ships by its status
 * changes, or lays the galaxy out again when its shape changed.
 */
export function StarMapView({
  dataset,
  palette,
  settings,
  onPick,
  onUnavailable,
  label = "Star map of agents and their work",
}: StarMapViewProps) {
  const makeScene = useContext(StarMapScenes);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Live | null>(null);
  const scene = useRef<ReturnType<typeof makeScene>>(null);
  const designs = useContext(StarMapDesigns);
  const companies = useContext(StarMapCompanies);
  const [labels, setLabels] = useState<PlacedLabel[]>([]);

  useEffect(() => {
    if (!canvas.current) return;
    const made = makeScene(canvas.current);
    scene.current = made;
    if (!made) return void onUnavailable?.();
    let last = performance.now();
    let request = 0;
    const tick = (at: number) => {
      const state = live.current;
      if (state) {
        state.now += ((at - last) / 1000) * state.engine.settings.pace;
        const box = canvas.current!.getBoundingClientRect();
        const frame = state.engine.frame(
          state.now,
          box.width / Math.max(1, box.height),
          reducedMotion(),
        );
        made.draw(frame);
        setLabels(LabelPlaces.place(frame.labels, (p) => made.project(p)));
      }
      last = at;
      request = requestAnimationFrame(tick);
    };
    const fit = new ResizeObserver(([entry]) => {
      if (entry)
        made.resize(
          entry.contentRect.width,
          entry.contentRect.height,
          globalThis.devicePixelRatio ?? 1,
        );
    });
    fit.observe(canvas.current);
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      fit.disconnect();
      made.dispose();
      scene.current = null;
      live.current = null;
    };
  }, [makeScene, onUnavailable]);

  useEffect(() => {
    const made = scene.current;
    if (!made) return;
    const state = live.current;
    if (state && DatasetChanges.sameAgents(state.dataset, dataset)) {
      for (const event of DatasetChanges.events(state.dataset, dataset))
        state.engine.apply(event, state.now);
      state.dataset = dataset;
      return;
    }
    const engine = new StarMapEngine(
      dataset,
      { ...settings, designs: { ...designs, ...settings.designs } },
      companies,
    );
    made.setGalaxy(engine.galaxy);
    live.current = { engine, dataset, now: state?.now ?? 0 };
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
      <canvas
        ref={canvas}
        className="starmap-canvas"
        role="img"
        aria-label={label}
        style={{ display: "block", width: "100%", height: "100%" }}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const ship = scene.current?.pick(
            event.clientX - box.left,
            event.clientY - box.top,
          );
          if (ship) onPick?.(ship);
        }}
      />
      <LabelOverlay labels={labels} />
    </div>
  );
}
