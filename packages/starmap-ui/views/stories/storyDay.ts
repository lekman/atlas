import { SampleCommanderDay, sampleDataset } from "@atlas/fixtures";

import type { DayView } from "../starmap/day";

/** The invented day's evening: a brief, a stand-up and a wrap, for the sample clients. */
export const STORY_DAY: DayView = SampleCommanderDay.evening("2026-10-19");

/** The sample clients' names, by id. */
export const storyClientName = (clientId: string) =>
  sampleDataset.clients.find((c) => c.id === clientId)?.name ?? clientId;
