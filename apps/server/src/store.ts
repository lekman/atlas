/**
 * Reads and writes the dataset. Every change after seeding arrives as an
 * event: the event is added to the log and its effect is written in the same
 * transaction, so the log and the records never disagree. The parts live in
 * `store-read.ts`, `store-seed.ts`, `store-events.ts` and `store-append.ts`.
 */
export { appendEvent } from "./store-append";
export { EventRejected } from "./store-effects";
export { listEvents, listRecentEvents, type StoredEvent } from "./store-events";
export { type Overlay, readDataset, readSnapshot } from "./store-read";
export { isEmpty, readSeedFile, seedDataset } from "./store-seed";
