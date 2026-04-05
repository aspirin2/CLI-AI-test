import { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  approveRun,
  conditionalApproveRun,
  createRun,
  getRunArtifacts,
  getRunById,
  getRunDebug,
  getRunEvidence,
  getRunEvents,
  getRunMessages,
  getRunState,
  getRunTasks,
  listRuns,
  proposeRunEdit,
  rejectRun,
  retryRun,
  startRun
} from "../modules/runs/service";
import { subscribeToRunEvents } from "../lib/runEvents";

const createRunSchema = z.object({
  title: z.string().min(1),
  userPrompt: z.string().min(1),
  normalizedIntent: z.string().optional()
});

export async function runsRoutes(app: FastifyInstance): Promise<void> {
  const paramsSchema = z.object({ id: z.string().min(1) });
  const decisionSchema = z.object({
    stage: z.string().min(1).default("human_gate"),
    comment: z.string().optional(),
    decidedBy: z.string().min(1).default("主")
  });
  const editProposalSchema = decisionSchema.extend({
    proposal: z.string().min(1)
  });

  app.get("/runs", async () => {
    return listRuns();
  });

  app.get("/runs/:id", async (request, reply) => {
    const params = paramsSchema.parse(request.params);
    const run = await getRunById(params.id);

    if (!run) {
      return reply.code(404).send({ message: "Run not found" });
    }

    return run;
  });

  app.post("/runs", async (request, reply) => {
    const payload = createRunSchema.parse(request.body);
    const run = await createRun(payload);
    return reply.code(201).send(run);
  });

  app.post("/runs/:id/start", async (request) => {
    const params = paramsSchema.parse(request.params);
    return startRun(params.id);
  });

  app.post("/runs/:id/retry", async (request) => {
    const params = paramsSchema.parse(request.params);
    return retryRun(params.id);
  });

  app.post("/runs/:id/approve", async (request) => {
    const params = paramsSchema.parse(request.params);
    const body = decisionSchema.parse(request.body ?? {});
    return approveRun({ runId: params.id, ...body });
  });

  app.post("/runs/:id/conditional-approve", async (request) => {
    const params = paramsSchema.parse(request.params);
    const body = decisionSchema.parse(request.body ?? {});
    return conditionalApproveRun({ runId: params.id, ...body });
  });

  app.post("/runs/:id/reject", async (request) => {
    const params = paramsSchema.parse(request.params);
    const body = decisionSchema.parse(request.body ?? {});
    return rejectRun({ runId: params.id, ...body });
  });

  app.post("/runs/:id/edit-proposal", async (request) => {
    const params = paramsSchema.parse(request.params);
    const body = editProposalSchema.parse(request.body ?? {});
    return proposeRunEdit({ runId: params.id, ...body });
  });

  app.get("/runs/:id/state", async (request, reply) => {
    const params = paramsSchema.parse(request.params);
    const state = await getRunState(params.id);

    if (!state) {
      return reply.code(404).send({ message: "Run not found" });
    }

    return state;
  });

  app.get("/runs/:id/events", async (request) => {
    const params = paramsSchema.parse(request.params);
    return getRunEvents(params.id);
  });

  app.get("/runs/:id/messages", async (request) => {
    const params = paramsSchema.parse(request.params);
    return getRunMessages(params.id);
  });

  app.get("/runs/:id/tasks", async (request) => {
    const params = paramsSchema.parse(request.params);
    return getRunTasks(params.id);
  });

  app.get("/runs/:id/artifacts", async (request) => {
    const params = paramsSchema.parse(request.params);
    return getRunArtifacts(params.id);
  });

  app.get("/runs/:id/evidence", async (request) => {
    const params = paramsSchema.parse(request.params);
    return getRunEvidence(params.id);
  });

  app.get("/runs/:id/debug", async (request, reply) => {
    const params = paramsSchema.parse(request.params);
    const debug = await getRunDebug(params.id);

    if (!debug) {
      return reply.code(404).send({ message: "Run not found" });
    }

    return debug;
  });

  app.get("/runs/:id/stream", async (request, reply) => {
    const params = paramsSchema.parse(request.params);
    const state = await getRunState(params.id);

    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });

    if (!state) {
      reply.raw.write(`event: error\ndata: ${JSON.stringify({ message: "Run not found" })}\n\n`);
      reply.raw.end();
      return reply.raw;
    }

    const writeEvent = (eventName: string, payload: unknown) => {
      reply.raw.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    writeEvent("snapshot", state);

    const unsubscribe = subscribeToRunEvents(params.id, (event) => {
      writeEvent(event.type, event.payload);
    });

    const heartbeat = setInterval(() => {
      reply.raw.write(": keepalive\n\n");
    }, 15000);

    request.raw.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      reply.raw.end();
    });

    return reply.raw;
  });
}
