import test from "node:test";
import assert from "node:assert/strict";
import { parseHeartbeat, unpackPresence, validInterest, PRESENCE_SCRIPT } from "../src/lib/presence.ts";

const ids = ["hoodie", "tee"];
const id = "12345678123412341234123456781234";

test("heartbeat validates catalogue IDs and deduplicates basket and watchlist membership", () => {
  assert.deepEqual(parseHeartbeat({ id, viewing: "hoodie", watchlist: ["hoodie", "hoodie"], basket: ["tee", "tee"] }, ids), {
    id, viewing: "hoodie", watchlist: ["hoodie"], basket: ["tee"]
  });
  assert.equal(parseHeartbeat({ id, viewing: "random" }, ids), null);
  assert.equal(parseHeartbeat({ id, basket: ["random"] }, ids), null);
  assert.equal(parseHeartbeat({ id: "not-an-id" }, ids), null);
  assert.deepEqual(parseHeartbeat({ id }, ids), { id, viewing: null, watchlist: [], basket: [] });
});

test("counts preserve distinct-browser totals even when categories overlap", () => {
  const expected = { count: 2, interests: {
    hoodie: { total: 2, viewing: 1, watchlist: 2, basket: 1 },
    tee: { total: 0, viewing: 0, watchlist: 0, basket: 0 }
  } };
  assert.deepEqual(unpackPresence([2,2,1,2,1,0,0,0,0], ids), expected);
  assert.equal(unpackPresence([2,3,2,2,2,0,0,0,0], ids), null);
  assert.equal(unpackPresence([2,1,2,1,0,0,0,0,0], ids), null);
  assert.equal(unpackPresence([2,1,0,0,0,0,0,0,0], ids), null);
  assert.equal(validInterest({ total: 0, viewing: 0, watchlist: -1, basket: 0 }), false);
});

test("one heartbeat uses a bounded Redis command budget independent of catalogue size", () => {
  const calls = [...PRESENCE_SCRIPT.matchAll(/redis\.call\("([A-Z]+)"/g)].map(match => match[1]);
  assert.deepEqual(calls, ["ZADD", "ZREMRANGEBYSCORE", "ZRANGE", "EXPIRE"]);
});
