import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { redisConnection } from "../lib/redis";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async () => {
    const [postgresResult, redisResult] = await Promise.all([
      prisma.$queryRaw`SELECT 1`,
      redisConnection.ping()
    ]);

    return {
      status: "ok",
      postgres: Array.isArray(postgresResult) ? "ok" : "ok",
      redis: redisResult
    };
  });
}
