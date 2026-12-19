// biome-ignore-all lint/plugin/@lekman/biome-config/barrel-only-reexports: baseline in architecture.json
import type { World } from "../types";
import { astronomerPainter } from "./canvas";
import {
  astronomerPhrases,
  astronomerReadout,
  astronomerStillMap,
} from "./language";
import { astronomerLook } from "./look";
import { astronomerStatusNames, astronomerVocabulary } from "./vocabulary";

export const astronomer: World = {
  ...astronomerLook,
  vocabulary: astronomerVocabulary,
  statusNames: astronomerStatusNames,
  painter: astronomerPainter,
  phrases: astronomerPhrases,
  readout: astronomerReadout,
  stillMap: astronomerStillMap,
};
