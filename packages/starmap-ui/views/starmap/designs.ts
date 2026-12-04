import type { Design } from "@atlas/starmap";
import type { SettingsStore } from "@atlas/starmap-scene";
import { createContext } from "react";

import { BrowserSettingsStore } from "./store";

/** One of the nine planet designs, for an app that names designs without the domain. */
export type PlanetDesign = Design;

/**
 * Planet designs a deployment fixes, by planet title, workstream id or
 * client id. The app provides them from its private configuration, so
 * no real name is written in this repository.
 */
export const StarMapDesigns = createContext<Readonly<Record<string, Design>>>(
  {},
);

/**
 * Clients that are the operator's own companies, by client id or page key,
 * labelled "company" on the map. The app provides them from its private
 * configuration.
 */
export const StarMapCompanies = createContext<readonly string[]>([]);

/**
 * Agents a deployment draws as the carrier, by agent id. The app provides
 * them from its private configuration, so no real agent id is written in
 * this repository.
 */
export const StarMapCarriers = createContext<readonly string[]>([]);

/**
 * Where the reader's Star Map settings are kept: the browser's storage
 * unless the app or a story provides another store.
 */
export const StarMapSettingsStore = createContext<SettingsStore>(
  new BrowserSettingsStore(),
);
