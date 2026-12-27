import test from "node:test";
import assert from "node:assert/strict";
import {
  addBasketItem, removeBasketItem, updateBasketQuantity, isValidBasketSize,
  basketItemKey, basketVariantLabel,
} from "../src/lib/basket.ts";

const medium = { productId: "r2r-hoodie", color: "Black", size: "M" };
const large = { ...medium, size: "L" };
const washed = { ...medium, color: "Washed Black" };
const hat = { productId: "diamond-hat", color: "Black", size: null };

test("same product and color in different sizes stay separate", () => {
  let items = addBasketItem([], medium, 1);
  items = addBasketItem(items, large, 1);
  items = addBasketItem(items, medium, 2);
  assert.deepEqual(items, [{ ...medium, quantity: 3 }, { ...large, quantity: 1 }]);
  assert.notEqual(basketItemKey(medium), basketItemKey(large));
  assert.equal(basketVariantLabel(large), "Black · Size L");
});

test("editing or removing one size never affects another size or color", () => {
  let items = [medium, large, washed, hat].map(variant => ({ ...variant, quantity: 1 }));
  items = updateBasketQuantity(items, large, 4);
  assert.deepEqual(items.map(item => item.quantity), [1, 4, 1, 1]);
  items = removeBasketItem(items, medium);
  assert.deepEqual(items.map(basketItemKey), [large, washed, hat].map(basketItemKey));
  items = updateBasketQuantity(items, large, 0);
  assert.deepEqual(items.map(basketItemKey), [washed, hat].map(basketItemKey));
});

test("a sized garment requires a size from its catalogue; unsized items still work", () => {
  assert.equal(isValidBasketSize(["M", "L"], null), false);
  assert.equal(isValidBasketSize(["M", "L"], "XL"), false);
  assert.equal(isValidBasketSize(["M", "L"], "M"), true);
  assert.equal(isValidBasketSize(undefined, null), true);
  assert.equal(isValidBasketSize([], "M"), false);
  const items = addBasketItem(addBasketItem([], hat, 1), hat, 1);
  assert.deepEqual(items, [{ ...hat, quantity: 2 }]);
  assert.equal(basketVariantLabel(hat), "Black");
});
