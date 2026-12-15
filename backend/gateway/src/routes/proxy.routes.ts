import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../config/env";
import { authenticate } from "../middleware/authenticate";
import { fail } from "../utils/api-response";

export const proxyRouter = Router();

const proxyTo = (target: string, prefix: string) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    // Express strips the mount path, so put it back for the downstream service
    pathRewrite: (path) => `${prefix}${path}`,
    on: {
      error: (_err, _req, res) => {
        // res can be a Response or a raw Socket; only respond on a real Response
        if ("writeHead" in res) {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ success: false, error: { message: "Service unavailable" } })
          );
        }
      },
    },
  });

// Public: login and register
proxyRouter.use("/auth", proxyTo(env.AUTH_SERVICE_URL, "/auth"));

// Protected: everything billing-related needs a valid JWT
proxyRouter.use("/api", authenticate, proxyTo(env.BILLING_SERVICE_URL, "/api"));

// Anything else
proxyRouter.use((_req, res) => fail(res, 404, "Route not found"));