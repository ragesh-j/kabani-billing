import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../config/env";
import { authenticate } from "../middleware/authenticate";
import { fail } from "../utils/api-response";

export const proxyRouter = Router();

const proxyTo = (target: string, prefix: string, headers: Record<string, string> = {}) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    headers,
    // Idempotent: works whether or not Express already stripped the prefix
    pathRewrite: (path) => (path.startsWith(prefix) ? path : `${prefix}${path}`),
    on: {
      error: (_err, _req, res) => {
        if ("writeHead" in res) {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: false, error: { message: "Service unavailable" } }));
        }
      },
    },
  });

// Public: login and register
proxyRouter.use("/auth", proxyTo(env.AUTH_SERVICE_URL, "/auth"));

// Protected: everything billing-related needs a valid JWT
proxyRouter.use(
  "/api",
  authenticate,
  proxyTo(env.BILLING_SERVICE_URL, "/api", { "x-internal-key": env.INTERNAL_API_KEY })
);

// Anything else
proxyRouter.use((_req, res) => fail(res, 404, "Route not found"));