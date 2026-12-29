/**
 * The tables of the core dataset: clients, agents, requirements, backlog items,
 * questions and decisions. Each record type in `@atlas/core` has one table.
 * Lists and nested objects are stored as JSON text.
 */
import type {
  AgentStatus,
  BacklogItem,
  Classification,
  Reach,
  Runtime,
} from "@atlas/core";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Columns every governed record has: its id, classification and boundary. */
const governed = {
  id: text().primaryKey(),
  classification: text().$type<Classification>().notNull(),
  boundary: text().notNull(),
};

/** The clients, one row each; `home` marks the owner's own client. */
export const clients = sqliteTable("clients", {
  ...governed,
  name: text().notNull(),
  home: integer({ mode: "boolean" }),
});

/** The Claude accounts agents run under. */
export const accounts = sqliteTable("accounts", {
  id: text().primaryKey(),
  label: text().notNull(),
  runtime: text().$type<Runtime>().notNull(),
});

/** Named groups of agents, each serving one client. */
export const agentGroups = sqliteTable("agent_groups", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  name: text().notNull(),
});

/** The agents and scripts on the map, with their status and what they work on. */
export const agents = sqliteTable("agents", {
  ...governed,
  groupId: text("group_id")
    .notNull()
    .references(() => agentGroups.id),
  name: text().notNull(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id),
  host: text().notNull(),
  reach: text().$type<Reach>().notNull(),
  status: text().$type<AgentStatus>().notNull(),
  workingOn: text("working_on", { mode: "json" }).$type<string[]>().notNull(),
  note: text().notNull(),
  /**
   * The agent a launch vessel was launched from; empty for every other
   * agent. The store checks it names an agent, so it carries no foreign key
   * and the migration only adds a column.
   */
  parentId: text("parent_id"),
});

/** What a client needs, open or done. */
export const requirements = sqliteTable("requirements", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  title: text().notNull(),
  state: text().$type<"open" | "done">().notNull(),
});

/** Named lines of work within a client. */
export const workstreams = sqliteTable("workstreams", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  title: text().notNull(),
  summary: text(),
  order: real(),
});

/** Backlog items: the work a client's requirements and workstreams break into. */
export const items = sqliteTable("items", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  requirementId: text("requirement_id"),
  workstreamId: text("workstream_id"),
  title: text().notNull(),
  summary: text(),
  state: text().$type<BacklogItem["state"]>().notNull(),
  priority: text().$type<BacklogItem["priority"]>().notNull(),
  tracker: text({ mode: "json" }).$type<BacklogItem["tracker"]>(),
  effort: text().$type<BacklogItem["effort"]>(),
  value: integer().$type<BacklogItem["value"]>(),
  scheduledFor: text("scheduled_for"),
  blocked: integer({ mode: "boolean" }),
  doneOn: text("done_on"),
  detailsId: text("details_id"),
  history: text({ mode: "json" }).$type<BacklogItem["history"]>(),
});

/** Open questions that block work until a person answers them. */
export const questions = sqliteTable("questions", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  title: text().notNull(),
  blocks: text().notNull(),
  asks: text().notNull(),
  state: text().$type<"open" | "answered">().notNull(),
  answer: text(),
});

/** Decisions made or proposed, optionally from a question. */
export const decisions = sqliteTable("decisions", {
  ...governed,
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  title: text().notNull(),
  decides: text(),
  fromQuestion: text("from_question"),
  state: text().$type<"made" | "proposed">().notNull(),
});
