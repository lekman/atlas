// biome-ignore-all lint/plugin/@lekman/biome-config/barrel-only-reexports: baseline in architecture.json
import { astronomer } from "./astronomer";
import { doctor } from "./doctor";
import { gardener } from "./gardener";
import { mariner } from "./mariner";
import { samurai } from "./samurai";
import type { World } from "./types";
import { woodsman } from "./woodsman";

/**
 * Every built world. A new world adds one import above and one key here, and
 * leaves `plannedWorlds`.
 */
export const worlds = {
  astronomer,
  mariner,
  woodsman,
  gardener,
  samurai,
  doctor,
} satisfies Record<string, World>;

export * from "./ambience";
export * from "./camera";
export * from "./labels";
export * from "./layout";
export * from "./lighting";
export { isWorldId, type WorldId, worldIds, worldLooks } from "./looks";
export * from "./paint";
export * from "./planned";
export * from "./scene";
export * from "./sound";
export * from "./svg";
export type * from "./types";
export { astronomer, doctor, gardener, mariner, samurai, woodsman };
