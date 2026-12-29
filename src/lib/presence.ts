export type ProductInterest = {
  total: number;
  viewing: number;
  watchlist: number;
  basket: number;
};

export type PresenceStatus = "loading" | "live" | "unconfigured" | "unavailable";
export type Presence = {
  status: PresenceStatus;
  count: number | null;
  interests: Record<string, ProductInterest> | null;
};

export const ACTIVE_WINDOW_MS = 90_000;
export const HEARTBEAT_INTERVAL_MS = 30_000;
export const ID_PATTERN = /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;

export function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function validInterest(value: unknown): value is ProductInterest {
  if (!value || typeof value !== "object") return false;
  const { total, viewing, watchlist, basket } = value as ProductInterest;
  return [total, viewing, watchlist, basket].every(validCount)
    && Math.max(viewing, watchlist, basket) <= total
    && total <= viewing + watchlist + basket;
}

export function parseHeartbeat(value: unknown, allowed: readonly string[]) {
  if (!value || typeof value !== "object") return null;
  const body = value as { id?: unknown; viewing?: unknown; watchlist?: unknown; basket?: unknown };
  if (typeof body.id !== "string" || !ID_PATTERN.test(body.id)) return null;
  const ids = new Set(allowed);
  if (body.viewing != null && (typeof body.viewing !== "string" || !ids.has(body.viewing))) return null;
  const parseIds = (list: unknown): string[] | null => {
    if (list === undefined) return [];
    if (!Array.isArray(list) || list.length > allowed.length || list.some(item => typeof item !== "string" || !ids.has(item))) return null;
    return [...new Set(list as string[])];
  };
  const watchlist = parseIds(body.watchlist);
  const basket = parseIds(body.basket);
  if (!watchlist || !basket) return null;
  return { id: body.id.toLowerCase(), viewing: body.viewing ?? null, watchlist, basket };
}

// The union set is updated only for a real positive signal. Redis deduplicates
// the same browser ID across tabs and across all three sources. A signal ages
// out after 90 seconds; storing last-seen timestamps (rather than immediately
// deleting absent signals) also handles different products open in other tabs.
export const PRESENCE_SCRIPT = `
local now = tonumber(ARGV[1])
local cutoff = now - tonumber(ARGV[2])
local session = ARGV[3]
local productIds = cjson.decode(ARGV[4])
local viewed = ARGV[5]
local watching = cjson.decode(ARGV[6])
local basket = cjson.decode(ARGV[7])
local function contains(items, id)
  for _, item in ipairs(items) do
    if item == id then return true end
  end
  return false
end
local function count(key, active)
  if active then
    redis.call("ZADD", key, "GT", now, session)
    redis.call("EXPIRE", key, 180)
  end
  redis.call("ZREMRANGEBYSCORE", key, "-inf", cutoff)
  return redis.call("ZCARD", key)
end
local result = {count(KEYS[1], true)}
for i, product in ipairs(productIds) do
  local offset = 1 + (i - 1) * 4
  local v = viewed == product
  local w = contains(watching, product)
  local b = contains(basket, product)
  result[#result + 1] = count(KEYS[offset + 1], v or w or b)
  result[#result + 1] = count(KEYS[offset + 2], v)
  result[#result + 1] = count(KEYS[offset + 3], w)
  result[#result + 1] = count(KEYS[offset + 4], b)
end
return result
`;

export function unpackPresence(result: unknown, ids: readonly string[]) {
  if (!Array.isArray(result) || result.length !== 1 + ids.length * 4 || !result.every(validCount)) return null;
  const [count, ...values] = result;
  const interests: Record<string, ProductInterest> = {};
  for (let i = 0; i < ids.length; i++) {
    const [total, viewing, watchlist, basket] = values.slice(i * 4, i * 4 + 4);
    const entry = { total, viewing, watchlist, basket };
    if (!validInterest(entry) || total > count) return null;
    interests[ids[i]] = entry;
  }
  return { count, interests };
}
