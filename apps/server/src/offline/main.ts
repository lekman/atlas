/**
 * The service worker behind `/offline.js`: it connects `OfflineCopies` to
 * the browser. The types are written out because the DOM and the worker
 * type libraries cannot be used in one project.
 */
import { OfflineCopies } from "./offline-copies";

interface WorkerEvent extends Event {
  waitUntil(work: Promise<unknown>): void;
}
interface FetchEvent extends WorkerEvent {
  request: Request;
  respondWith(response: Promise<Response>): void;
}
interface Worker {
  location: { origin: string };
  clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(type: "fetch", listener: (event: FetchEvent) => void): void;
  addEventListener(type: string, listener: (event: WorkerEvent) => void): void;
}

const worker = globalThis as unknown as Worker;
const NAME = "atlas-offline";

const copies = new OfflineCopies({
  fetch: (url) => fetch(url, { credentials: "same-origin" }),
  store: {
    match: async (url) => (await caches.open(NAME)).match(url),
    put: async (url, response) => (await caches.open(NAME)).put(url, response),
    clear: async () => {
      await caches.delete(NAME);
    },
  },
  wait: (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
});

worker.addEventListener("install", (event) =>
  event.waitUntil(worker.skipWaiting()),
);
worker.addEventListener("activate", (event) =>
  event.waitUntil(worker.clients.claim()),
);
worker.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  if (!OfflineCopies.keeps(method, url, worker.location.origin)) return;
  const { response, finished } = copies.answer(url);
  event.respondWith(response);
  // The server may answer after the page got its copy, and that answer still counts.
  event.waitUntil(finished);
});
