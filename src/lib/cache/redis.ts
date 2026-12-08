import Redis from "ioredis";

interface MemoryCacheEntry {
  value: string;
  expiresAt: number | null;
}

const MAX_MEMORY_ENTRIES = 5000;
const memoryCache = new Map<string, MemoryCacheEntry>();

let redisClient: Redis | null | undefined;

function getRedisClient(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    redisClient = null;
    return null;
  }
  try {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 800,
    });
    redisClient.on("error", () => {
      // Fall back silently to memory/DB cache when Redis is unreachable
    });
    return redisClient;
  } catch {
    redisClient = null;
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const mem = memoryCache.get(key);
  if (mem) {
    if (mem.expiresAt === null || mem.expiresAt > Date.now()) {
      try {
        return JSON.parse(mem.value) as T;
      } catch {
        memoryCache.delete(key);
      }
    } else {
      memoryCache.delete(key);
    }
  }

  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const raw = await redis.get(key);
    if (!raw) return null;
    setMemory(key, raw, 300);
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds = 3600
): Promise<void> {
  const serialized = JSON.stringify(value);
  setMemory(key, serialized, ttlSeconds);

  const redis = getRedisClient();
  if (!redis) return;
  try {
    await redis.set(key, serialized, "EX", ttlSeconds);
  } catch {
    // Ignore Redis write errors; memory + PostgreSQL remain authoritative
  }
}

function setMemory(key: string, value: string, ttlSeconds: number): void {
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    value,
    expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
  });
}

export function clearMemoryCache(): void {
  memoryCache.clear();
}
