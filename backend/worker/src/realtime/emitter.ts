import IORedis from "ioredis";
import { Emitter } from "@socket.io/redis-emitter";
import { env } from "../config/env";

const publisher = new IORedis(env.REDIS_URL);
publisher.on("error", (err) => console.error("emitter redis error:", err.message));

const emitter = new Emitter(publisher);

// Must match the room name used in the gateway
export const emitToUser = (userId: string, event: string, payload: unknown) => {
  emitter.to(`user:${userId}`).emit(event, payload);
};