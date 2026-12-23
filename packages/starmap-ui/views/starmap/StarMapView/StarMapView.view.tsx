// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { DETAIL_LEVELS } from "@atlas/starmap";
import { useContext, useEffect, useRef, useState } from "react";
import { CaptionBanner } from "../CaptionBanner";
import { StarMapCarriers, StarMapCompanies, StarMapDesigns } from "../designs";
import { CanvasFit } from "../fit";
import { LabelOverlay } from "../LabelOverlay";
import { LabelRoom } from "../label-room";
import { LabelPlaces } from "../labels";
import { type Live, LiveEngine } from "../live";
import { FrameMeter } from "../meter";
import { Motion } from "../motion";
import { PanelBoxes } from "../panel-boxes";
import { StarMapCanvas } from "../StarMapCanvas";
import { StarMapScenes } from "../scenes";
import { useCanvasInput } from "../useCanvasInput";
import type { Overlay, StarMapViewProps } from "./types";

/** Nothing over the canvas yet. */
const EMPTY: Overlay = { labels: [], caption: null };

/**
 * The Star Map: a canvas that runs the engine on Atlas's data and hands each
 * frame to the app's renderer. A new reading moves ships by its status
 * changes, or lays the galaxy out again when its shape changed. A drag on
 * the canvas, with the mouse or one finger, turns and tilts the 3D view
 * around what it shows; two fingers and the wheel zoom it, and `onMove`
 * hears of it. A click on the canvas does nothing: the Fleet panel follows
 * and opens agents. Labels keep apart from each other and clear of the
 * panels the screen draws over the map.
 */
export function StarMapView(props: StarMapViewProps) {
  const { dataset, palette, settings } = props;
  const makeScene = useContext(StarMapScenes);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Live | null>(null);
  const scene = useRef<ReturnType<typeof makeScene>>(null);
  const designs = useContext(StarMapDesigns);
  const companies = useContext(StarMapCompanies);
  const carriers = useContext(StarMapCarriers);
  const [overlay, setOverlay] = useState<Overlay>(EMPTY);
  // The latest props, so new callbacks keep the scene.
  const latest = useRef(props);
  latest.current = props;
  const applied = useRef(-1);
  const moved = useRef<(() => void) | undefined>(undefined);
  moved.current = props.onMove;
  useCanvasInput(canvas, live, moved);

  useEffect(() => {
    if (!canvas.current) return;
    const made = makeScene(canvas.current);
    scene.current = made;
    if (!made) return void latest.current.onUnavailable?.();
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
        const labels = LabelRoom.settle(
          LabelPlaces.place(frame.labels, (p) => made.project(p)),
          PanelBoxes.of(
            canvas.current!.parentElement?.parentElement ?? null,
            box,
          ),
        );
        setOverlay({ labels, caption: frame.caption });
        const cap = DETAIL_LEVELS[state.engine.settings.detail].pixelRatio;
        const reading = meter.tick(at, {
          ...size,
          ratio: Math.min(size.ratio, cap),
        });
        if (reading) latest.current.onMeter?.(reading);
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
      carriers,
    });
    if (next.rebuilt) made.setGalaxy(next.live.engine.galaxy);
    if (next.rebuilt && live.current) latest.current.onRelayout?.();
    live.current = next.live;
  }, [dataset, settings, designs, companies, carriers]);

  // Each Atlas event moves the engine once: a message becomes a beam, a launch a new craft.
  useEffect(() => {
    const events = props.events ?? [];
    applied.current = LiveEngine.feed(live.current, events, applied.current);
  }, [props.events]);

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
      />
      <LabelOverlay labels={overlay.labels} />
      <CaptionBanner frame={overlay.caption} raised={props.captionRaised} />
    </div>
  );
}
