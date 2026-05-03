import { eq } from "drizzle-orm";
import { db } from "./db/index.js";
import * as schema from "./db/schema.js";

const DEFAULT_ORG = "Default Org";
const DEV_EMAIL = "dev@local.tpm";

export async function ensureSeed(): Promise<{
  orgId: string;
  userId: string;
  projectId: string | null;
}> {
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.name, DEFAULT_ORG))
    .limit(1);

  if (org) {
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.orgId, org.id))
      .limit(1);
    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.orgId, org.id))
      .limit(1);
    return {
      orgId: org.id,
      userId: user?.id ?? "",
      projectId: project?.id ?? null,
    };
  }

  const [newOrg] = await db
    .insert(schema.organizations)
    .values({ name: DEFAULT_ORG })
    .returning();

  const [newUser] = await db
    .insert(schema.users)
    .values({ orgId: newOrg.id, email: DEV_EMAIL })
    .returning();

  const [newProject] = await db
    .insert(schema.projects)
    .values({
      orgId: newOrg.id,
      name: "Sample program",
      description: "Use agents from the web UI to scope, track dependencies, risks, and status.",
    })
    .returning();

  return {
    orgId: newOrg.id,
    userId: newUser.id,
    projectId: newProject.id,
  };
}
