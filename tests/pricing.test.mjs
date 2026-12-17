import test from "node:test";
import assert from "node:assert/strict";
import { applyPromotion, getPromotionPrice, isPromotionActive } from "../pricing.js";

test("프로모션은 한국 시간 12월 16일부터 31일까지 적용", () => {
  assert.equal(isPromotionActive(new Date("2026-12-15T14:59:59Z")), false);
  assert.equal(isPromotionActive(new Date("2026-12-15T15:00:00Z")), true);
  assert.equal(isPromotionActive(new Date("2026-12-31T14:59:59Z")), true);
  assert.equal(isPromotionActive(new Date("2026-12-31T15:00:00Z")), false);
});

test("프로모션 기간에는 상품 가격에서 10% 할인", () => {
  const duringPromotion = new Date("2026-12-17T03:00:00Z");
  assert.equal(getPromotionPrice(12000, duringPromotion), 10800);
  assert.equal(getPromotionPrice(16500, duringPromotion), 14850);
  assert.equal(getPromotionPrice(12000, new Date("2027-01-01T00:00:00Z")), 12000);
});

test("할인 상품은 원가를 보존하고 기간 외에는 정상 가격을 유지", () => {
  const products = [{ id: "P01", name: "머그컵", price: 12000 }];
  const discountedProducts = applyPromotion(products, new Date("2026-12-17T03:00:00Z"));
  assert.deepEqual(discountedProducts, [
    { id: "P01", name: "머그컵", originalPrice: 12000, price: 10800 },
  ]);
  assert.deepEqual(applyPromotion(discountedProducts, new Date("2026-12-17T03:00:00Z")), [
    { id: "P01", name: "머그컵", originalPrice: 12000, price: 10800 },
  ]);
  assert.deepEqual(applyPromotion(discountedProducts, new Date("2027-01-01T00:00:00Z")), [
    { id: "P01", name: "머그컵", originalPrice: 12000, price: 12000 },
  ]);
});

test("잘못된 상품 가격은 거절", () => {
  assert.throws(() => getPromotionPrice(-1, new Date("2026-12-17T03:00:00Z")), RangeError);
});
