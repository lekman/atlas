import type { Scene } from "@atlas/starmap-scene";
import { createContext } from "react";

/** Makes the renderer for a canvas, or null where none can draw. */
export type SceneMaker = (canvas: HTMLCanvasElement) => Scene | null;

/**
 * Which renderer the Star Map draws with. The app provides it at start-up,
 * so the views never depend on a renderer, and stories provide one that
 * draws nothing.
 */
export const StarMapScenes = createContext<SceneMaker>(() => null);
