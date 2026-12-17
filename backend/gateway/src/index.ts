import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env";
import { proxyRouter } from "./routes/proxy.routes";
import { errorHandler } from "./middleware/error-handler";
import { createSocketServer } from "./socket";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

// Note: no express.json() here. The gateway streams request bodies untouched,
// so the proxy can forward them without re-serialising.

app.get("/health", (_req, res) => {
  res.json({ success: true, data: { service: "gateway" } });
});

app.use(proxyRouter);
app.use(errorHandler);

// Express and Socket.IO share one HTTP server (and one port)
const server = http.createServer(app);
createSocketServer(server);


server.listen(env.GATEWAY_PORT, () => console.log(`gateway on :${env.GATEWAY_PORT}`));