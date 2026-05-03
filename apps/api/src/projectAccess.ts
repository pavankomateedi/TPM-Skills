import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "./db/index.js";
import * as schema from "./db/schema.js";

/** Project is visible and writable if not past post-completion retention window. */
export function projectActiveCondition() {
  return or(
    isNull(schema.projects.retentionExpiresAt),
    gt(schema.projects.retentionExpiresAt, sql`now()`),
  );
}

export async function getActiveProjectById(projectId: string) {
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(and(eq(schema.projects.id, projectId), projectActiveCondition()))
    .limit(1);
  return project ?? null;
}
