import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db/index.js";
import * as schema from "./db/schema.js";
import { getActiveProjectById, projectActiveCondition } from "./projectAccess.js";
import { retentionExpiresAt } from "./retention.js";
import { ensureSeed } from "./seed.js";
import { completeChat } from "./services/llm.js";
import { buildMessages } from "./services/messages.js";
import {
  artifactTypeForAgent,
  tryParseStructuredJson,
} from "./services/artifact.js";
import { isAgentType, type AgentType } from "@tpm/agent-prompts";

const runBodySchema = z.object({
  message: z.string().min(1),
  context: z.string().optional(),
});

async function buildServer() {
  await ensureSeed();

  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: true,
  });

  app.get("/health", async () => ({ ok: true }));

  app.get("/projects", async () => {
    const rows = await db
      .select()
      .from(schema.projects)
      .where(projectActiveCondition())
      .orderBy(desc(schema.projects.createdAt));
    return { projects: rows };
  });

  app.post("/projects", async (request, reply) => {
    const bodySchema = z.object({
      name: z.string().min(1).max(256),
      description: z.string().optional(),
      startedAt: z.string().optional(),
    });
    const parsed = bodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    let startedAt: Date | undefined;
    if (parsed.data.startedAt) {
      startedAt = new Date(parsed.data.startedAt);
      if (Number.isNaN(startedAt.getTime())) {
        return reply.status(400).send({ error: "Invalid startedAt" });
      }
    }
    const { orgId } = await ensureSeed();
    const [row] = await db
      .insert(schema.projects)
      .values({
        orgId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        ...(startedAt ? { startedAt } : {}),
      })
      .returning();
    return { project: row };
  });

  app.patch("/projects/:projectId", async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const bodySchema = z.object({
      startedAt: z.string().optional(),
      completedAt: z.union([z.string(), z.null()]).optional(),
    });
    const parsed = bodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const project = await getActiveProjectById(projectId);
    if (!project) {
      return reply.status(404).send({ error: "Project not found" });
    }

    const updates: {
      startedAt?: Date;
      completedAt?: Date | null;
      retentionExpiresAt?: Date | null;
    } = {};

    if (parsed.data.startedAt !== undefined) {
      const d = new Date(parsed.data.startedAt);
      if (Number.isNaN(d.getTime())) {
        return reply.status(400).send({ error: "Invalid startedAt" });
      }
      updates.startedAt = d;
    }

    if (parsed.data.completedAt === null) {
      updates.completedAt = null;
      updates.retentionExpiresAt = null;
    } else if (typeof parsed.data.completedAt === "string") {
      const d = new Date(parsed.data.completedAt);
      if (Number.isNaN(d.getTime())) {
        return reply.status(400).send({ error: "Invalid completedAt" });
      }
      updates.completedAt = d;
      updates.retentionExpiresAt = retentionExpiresAt(d);
    }

    if (Object.keys(updates).length === 0) {
      return reply.status(400).send({ error: "No valid fields to update" });
    }

    const [row] = await db
      .update(schema.projects)
      .set(updates)
      .where(eq(schema.projects.id, projectId))
      .returning();
    return { project: row };
  });

  app.get("/projects/:projectId", async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const project = await getActiveProjectById(projectId);
    if (!project) {
      return reply.status(404).send({ error: "Project not found" });
    }
    const runs = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.projectId, projectId))
      .orderBy(desc(schema.agentRuns.createdAt))
      .limit(50);
    const projectArtifacts = await db
      .select()
      .from(schema.artifacts)
      .where(eq(schema.artifacts.projectId, projectId))
      .orderBy(desc(schema.artifacts.createdAt))
      .limit(50);
    return { project, agentRuns: runs, artifacts: projectArtifacts };
  });

  app.post(
    "/projects/:projectId/agents/:agentType/run",
    async (request, reply) => {
      const { projectId, agentType: agentTypeRaw } = request.params as {
        projectId: string;
        agentType: string;
      };

      if (!isAgentType(agentTypeRaw)) {
        return reply.status(400).send({ error: "Invalid agent type" });
      }
      const agentType = agentTypeRaw as AgentType;

      const parsed = runBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const { message, context } = parsed.data;

      if (!(await getActiveProjectById(projectId))) {
        return reply.status(404).send({ error: "Project not found" });
      }

      const [run] = await db
        .insert(schema.agentRuns)
        .values({
          projectId,
          agentType,
          status: "running",
          inputJson: { message, context },
        })
        .returning();

      try {
        const messages = buildMessages(agentType, message, context);
        const full = await completeChat(messages);
        const outputJson = tryParseStructuredJson(full);

        await db
          .update(schema.agentRuns)
          .set({
            status: "completed",
            outputText: full,
            outputJson: outputJson ?? undefined,
            updatedAt: sql`now()`,
          })
          .where(eq(schema.agentRuns.id, run.id));

        if (outputJson) {
          const title =
            (typeof outputJson.title === "string" && outputJson.title) ||
            `${agentType} output`;
          await db.insert(schema.artifacts).values({
            projectId,
            type: artifactTypeForAgent(agentType),
            title,
            contentJson: outputJson,
            contentMd: full,
          });
        }

        return reply.send({
          agentRunId: run.id,
          status: "completed" as const,
          outputText: full,
          outputJson: outputJson ?? null,
        });
      } catch (err) {
        const messageText = err instanceof Error ? err.message : String(err);
        await db
          .update(schema.agentRuns)
          .set({
            status: "failed",
            error: messageText,
            updatedAt: sql`now()`,
          })
          .where(eq(schema.agentRuns.id, run.id));
        return reply.status(502).send({
          error: messageText,
          agentRunId: run.id,
          status: "failed" as const,
        });
      }
    },
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen({ port, host: "0.0.0.0" });
  return app;
}

buildServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
