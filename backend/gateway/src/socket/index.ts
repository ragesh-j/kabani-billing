import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import IORedis from "ioredis";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export const userRoom = (userId: string) => `user:${userId}`;

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.CORS_ORIGIN, credentials: true },
  });

  // The Redis adapter lets events published by the worker reach this server
  const pubClient = new IORedis(env.REDIS_URL);
  const subClient = pubClient.duplicate();
  pubClient.on("error", (err) => console.error("socket redis pub error:", err.message));
  subClient.on("error", (err) => console.error("socket redis sub error:", err.message));
  io.adapter(createAdapter(pubClient, subClient));

  // Authenticate every connection before it is accepted
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
      return next(new Error("Unauthorized"));
    }
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
      socket.data.userId = String(payload.sub);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    // The user id comes from the verified token, never from the client
    socket.join(userRoom(userId));
    console.log(`socket connected: user ${userId} (${socket.id})`);
    socket.on("disconnect", () => console.log(`socket disconnected: ${socket.id}`));
  });

  return io;
}