// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
import { HerdrAskReader, type HerdrAsks } from "@atlas/core";

export type { HerdrAsks };

/** What a message asks of the reader, or null when it asks nothing. The rule lives in `@atlas/core`, so the server reads it the same way. */
export const herdrAsks = (text: string | null | undefined): HerdrAsks | null =>
  HerdrAskReader.read(text);

/** The last paragraph of a message, in one line, for a row's note. */
export const lastParagraph = (text: string | null | undefined): string =>
  HerdrAskReader.lastParagraph(text);
