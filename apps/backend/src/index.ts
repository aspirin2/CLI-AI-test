import Fastify from "fastify";
import cors from "@fastify/cors";
import { env } from "./config/env";
import { runsRoutes } from "./routes/runs";
import { healthRoutes } from "./routes/health";
import { startOrchestratorWorker } from "./workers/orchestratorWorker";

const app = Fastify({
  logger: true
});

async function bootstrap(): Promise<void> {
  await app.register(cors, {
    origin: true
  });

  await app.register(healthRoutes, {
    prefix: "/api"
  });

  await app.register(runsRoutes, {
    prefix: "/api"
  });

  startOrchestratorWorker();

  await app.listen({
    host: "0.0.0.0",
    port: env.PORT
  });
}

bootstrap().catch((error) => {
  app.log.error(error);
  process.exit(1);
});
