/**
 * What every API route shares: the options with their defaults, the event
 * streams, the record path, and the datasets the routes read. Sources that
 * record events or change what views show are connected here.
 */
import type { AtlasEvent, Dataset } from "@atlas/core";

import { type AgentActivity, createAgentActivity } from "./agent-activity";
import { createQuestionService, type QuestionService } from "./agent-questions";
import type { ApiOptions } from "./api";
import { mergedNow, servedDataset, taskOverlay } from "./api-dataset";
import {
  type ApiStreams,
  createStreams,
  refreshFrame,
  streamFrame,
} from "./api-streams";
import {
  type NodeLookup,
  type NodeNameLookup,
  tailscaleNodeLookup,
  tailscaleNodeNameLookup,
} from "./identity";
import { QuestionRelay } from "./question-relay";
import { ShipNames } from "./ship-names";
import {
  appendEvent,
  type Overlay,
  readDataset,
  type StoredEvent,
} from "./store";
import type { MergedDataset } from "./task-source";

/** The options with their defaults, and what the routes share. */
export interface ApiContext extends ApiOptions {
  requireTokens: boolean;
  lookupNode: NodeLookup;
  lookupNodeName: NodeNameLookup;
  fakeDevelopment: boolean;
  streams: ApiStreams;
  /** The task database's records laid over SQLite, with a task source. */
  overlay: Overlay | undefined;
  /** What each agent's session is doing, from the collector. */
  activity: AgentActivity;
  /** Questions agents ask the person. */
  questions: QuestionService;
  /** Stores an event and streams it to every open view. */
  record(event: AtlasEvent): StoredEvent;
  /** Tells every open page to reload the dataset. */
  refresh(): void;
  /** The SQLite dataset with the overlay. */
  read(): Dataset;
  /** The dataset views read, laid over `dataset`. */
  served(dataset: Dataset): Dataset;
  /** The merge as of now, or `undefined` before a good read. */
  merged(): MergedDataset | undefined;
}

/** The shared state of one API, before any source is connected. */
export function createApiContext(options: ApiOptions): ApiContext {
  const { database, tasks, github, idle } = options;
  const fakeDevelopment = options.fakeDevelopment ?? false;
  const streams = createStreams(database, options.build);
  const overlay = taskOverlay(tasks);
  const activity = createAgentActivity();
  function record(event: AtlasEvent): StoredEvent {
    const stored = appendEvent(database, event, new Date(), overlay);
    streams.broadcast(streamFrame(stored));
    return stored;
  }
  // Agents' questions record their signals and answers through the same path.
  const service = createQuestionService({
    database,
    record,
    ...(options.messages ? { messages: options.messages } : {}),
  });
  // New questions also reach Commander, when the messages name it.
  const relayTo = QuestionRelay.target(options.messages);
  const questions =
    options.messages && relayTo
      ? QuestionRelay.wrap(service, {
          database,
          messages: options.messages,
          to: relayTo,
        })
      : service;
  return {
    ...options,
    requireTokens: options.requireTokens ?? false,
    lookupNode: options.lookupNode ?? tailscaleNodeLookup(),
    lookupNodeName: options.lookupNodeName ?? tailscaleNodeNameLookup(),
    fakeDevelopment,
    streams,
    overlay,
    activity,
    questions,
    record,
    refresh: () =>
      streams.broadcast(refreshFrame(tasks?.health().lastRefresh ?? null)),
    read: () => readDataset(database, overlay),
    served: (dataset) =>
      servedDataset(ShipNames.overlay(database, dataset), {
        github,
        fakeDevelopment,
        idle,
        activity,
      }),
    merged: () => mergedNow(database, tasks),
  };
}

/**
 * Connects the sources: GitHub events, session status, idle agents and the
 * backup go through the record path, and a change in tasks, GitHub state,
 * the roster, sessions or idle agents reloads open pages. Returns a way to
 * stop listening, which also stops the backup watcher.
 */
export function connectSources(context: ApiContext): () => void {
  const { tasks, github, sessions, roster, idle, herdr, backup, refresh } =
    context;
  const connection = { dataset: context.read, record: context.record };
  const stopRefreshes = tasks?.subscribe(refresh);
  github?.connect(connection);
  const stopGithub = github?.subscribe(refresh);
  sessions?.connect(connection);
  const stopRoster = roster?.subscribe(refresh);
  const stopSessions = sessions?.subscribe(refresh);
  idle?.connect(connection);
  herdr?.connect(connection);
  backup?.connect(connection);
  const stopIdle = idle?.subscribe(refresh);
  return () => {
    stopRefreshes?.();
    stopGithub?.();
    stopSessions?.();
    stopRoster?.();
    stopIdle?.();
    backup?.stop();
  };
}
