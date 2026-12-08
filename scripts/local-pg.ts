import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

async function main() {
  const dataDir = path.resolve(process.cwd(), ".pgdata");
  const port = Number(process.env.LOCAL_PG_PORT ?? 5432);
  const host = "127.0.0.1";

  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    port,
    host,
    maxConnections: 20,
  });

  await server.start();
  console.log(`[local-pg] PGlite PostgreSQL server listening on ${host}:${port} (dataDir: ${dataDir})`);

  const shutdown = async () => {
    console.log("[local-pg] Shutting down...");
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[local-pg] Fatal error:", err);
  process.exit(1);
});
