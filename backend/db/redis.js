// db/redis.js — Cliente Redis (ioredis)
// Usado por DashboardService (caché TTL) y ReservasService (lock distribuido)
const Redis = require("ioredis");

function createNoopRedisClient() {
  const noop = {
    async get() {
      return null;
    },
    async set() {
      return "OK";
    },
    async setex() {
      return "OK";
    },
    async del() {
      return 1;
    },
    async quit() {
      return "OK";
    },
    disconnect() {},
    on() {
      return noop;
    },
  };

  return noop;
}

const redisEnabled = process.env.REDIS_ENABLED === "true";

if (!redisEnabled) {
  module.exports = createNoopRedisClient();
} else {
  const redis = new Redis({
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379"),
    password: process.env.REDIS_PASSWORD || undefined,
    retryStrategy: () => null,
  });

  redis.on("connect", () => console.log("✓ Redis conectado"));
  redis.on("error", () => {});

  module.exports = redis;
}
