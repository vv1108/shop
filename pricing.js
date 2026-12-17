const promotionDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const PROMOTION_DISCOUNT_PERCENT = 10;

function assertValidPrice(price) {
  if (!Number.isInteger(price) || price < 0) {
    throw new RangeError(`허용되지 않는 상품 가격: ${String(price)}`);
  }
}

export function isPromotionActive(now = new Date()) {
  const dateParts = Object.fromEntries(
    promotionDateFormatter
      .formatToParts(now)
      .filter(({ type }) => ["year", "month", "day"].includes(type))
      .map(({ type, value }) => [type, value])
  );
  const today = `${dateParts.year}${dateParts.month}${dateParts.day}`;
  return today >= "20261216" && today <= "20261231";
}

function discountedPrice(price) {
  return Math.round(price * (100 - PROMOTION_DISCOUNT_PERCENT) / 100);
}

export function getPromotionPrice(price, now = new Date()) {
  assertValidPrice(price);
  return isPromotionActive(now) ? discountedPrice(price) : price;
}

export function applyPromotion(products, now = new Date()) {
  const active = isPromotionActive(now);
  return products.map((product) => {
    const originalPrice = product.originalPrice ?? product.price;
    assertValidPrice(originalPrice);
    return {
      ...product,
      originalPrice,
      price: active ? discountedPrice(originalPrice) : originalPrice,
    };
  });
}
