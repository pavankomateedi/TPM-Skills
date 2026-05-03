import "dotenv/config";
import { and, eq, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import * as schema from "../db/schema.js";

/**
 * Hard-delete projects whose retention window has ended.
 * Child `agent_runs` and `artifacts` rows are removed via ON DELETE CASCADE.
 */
async function main() {
  const expired = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .where(
      and(
        isNotNull(schema.projects.retentionExpiresAt),
        lte(schema.projects.retentionExpiresAt, sql`now()`),
      ),
    );

  if (expired.length === 0) {
    console.log("No expired projects to purge.");
    return;
  }

  for (const row of expired) {
    await db.delete(schema.projects).where(eq(schema.projects.id, row.id));
    console.log("Purged project", row.id);
  }

  console.log(`Done. Purged ${expired.length} project(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
