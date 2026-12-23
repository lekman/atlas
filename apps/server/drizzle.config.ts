import { defineConfig } from "drizzle-kit";

/** Read by `bun run migrations`, which writes a new migration into `drizzle/`. */
export default defineConfig({
  dialect: "sqlite",
  schema: [
    "./src/schema.ts",
    "./src/question-relay.ts",
    "./src/ship-names.ts",
    "./src/stats/backfill-store.ts",
  ],
  out: "./drizzle",
});
