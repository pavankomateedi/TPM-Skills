import {
  pgTable,
  text,
  timestamp,
  uuid,
  jsonb,
  varchar,
} from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 256 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organizations.id),
  email: varchar("email", { length: 320 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organizations.id),
  name: varchar("name", { length: 256 }).notNull(),
  description: text("description"),
  /** Program start (defaults to creation time; may be backfilled). */
  startedAt: timestamp("started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  /** When the program was marked complete; null while active. */
  completedAt: timestamp("completed_at", { withTimezone: true }),
  /**
   * After completion, data is retained until this time (typically
   * `completedAt` + 2 years). Null while project is not complete.
   */
  retentionExpiresAt: timestamp("retention_expires_at", {
    withTimezone: true,
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const artifacts = pgTable("artifacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 32 }).notNull(),
  title: varchar("title", { length: 512 }),
  contentJson: jsonb("content_json").$type<Record<string, unknown>>(),
  contentMd: text("content_md"),
  version: varchar("version", { length: 16 }).notNull().default("1"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const agentRuns = pgTable("agent_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  agentType: varchar("agent_type", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  inputJson: jsonb("input_json").$type<Record<string, unknown>>(),
  outputText: text("output_text"),
  outputJson: jsonb("output_json").$type<Record<string, unknown>>(),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
