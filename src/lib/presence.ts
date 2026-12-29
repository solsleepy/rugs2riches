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

// A single short-lived sorted set holds distinct browser/signal pairs.
// Refresh all positive signals in one ZADD and aggregate the active members
// in Lua. Four Redis subcommands per heartbeat keep the free quota practical.
export const PRESENCE_SCRIPT = `
local now = tonumber(ARGV[1])
local cutoff = now - tonumber(ARGV[2])
local session = ARGV[3]
local productIds = cjson.decode(ARGV[4])
local viewed = ARGV[5]
local watching = cjson.decode(ARGV[6])
local basket = cjson.decode(ARGV[7])
local key = KEYS[1]
local args = {key, "GT", now, session .. "|online"}
local function add(signal, product)
  args[#args + 1] = now
  args[#args + 1] = session .. "|" .. signal .. "|" .. product
end
if viewed ~= "" then add("viewing", viewed) end
for _, product in ipairs(watching) do add("watchlist", product) end
for _, product in ipairs(basket) do add("basket", product) end
redis.call("ZADD", unpack(args))
redis.call("ZREMRANGEBYSCORE", key, "-inf", cutoff)
local members = redis.call("ZRANGE", key, 0, -1)
redis.call("EXPIRE", key, 180)
local online = {}
local onlineCount = 0
local interests = {}
for _, product in ipairs(productIds) do
  interests[product] = { total = 0, viewing = 0, watchlist = 0, basket = 0, seen = {} }
end
for _, member in ipairs(members) do
  local browser, signal, product = string.match(member, "^([^|]+)|([^|]+)|?(.*)$")
  if browser and not online[browser] then
    online[browser] = true
    onlineCount = onlineCount + 1
  end
  local item = interests[product]
  if item and (signal == "viewing" or signal == "watchlist" or signal == "basket") then
    item[signal] = item[signal] + 1
    if not item.seen[browser] then
      item.seen[browser] = true
      item.total = item.total + 1
    end
  end
end
local result = {onlineCount}
for _, product in ipairs(productIds) do
  local item = interests[product]
  result[#result + 1] = item.total
  result[#result + 1] = item.viewing
  result[#result + 1] = item.watchlist
  result[#result + 1] = item.basket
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
