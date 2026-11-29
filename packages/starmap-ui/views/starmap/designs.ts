import type { Design } from "@atlas/starmap";
import { createContext } from "react";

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
