/**
 * The event log and the machines allowed to call Atlas.
 */
import type { AtlasEvent } from "@atlas/core";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Every event, in the order it was received. Rows are only ever added: the
 * log is the history the map replays and the record of who changed what.
 */
export const events = sqliteTable("events", {
  sequence: integer().primaryKey({ autoIncrement: true }),
  receivedAt: text("received_at").notNull(),
  type: text().$type<AtlasEvent["type"]>().notNull(),
  event: text({ mode: "json" }).$type<AtlasEvent>().notNull(),
});

/**
 * A machine allowed to call Atlas. Its token is stored only as a SHA-256
 * hash, and is accepted only from the Tailscale node it was issued to.
 */
export const machines = sqliteTable("machines", {
  id: text().primaryKey(),
  /** The Tailscale node's stable id, as `tailscale whois` reports it. */
  nodeStableId: text("node_stable_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  /** The client ids the machine may see, or `["*"]` for every client. */
  clients: text({ mode: "json" }).$type<string[]>().notNull(),
  issuedAt: text("issued_at").notNull(),
  revokedAt: text("revoked_at"),
});
