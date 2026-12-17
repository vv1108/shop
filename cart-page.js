import { removeItem, setQuantity, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";
import { applyPromotion } from "./pricing.js";

const cartList = document.querySelector("#cart");
const cartEmpty = document.querySelector("#cart-empty");
const cartMessage = document.querySelector("#cart-message");
const cartSummary = document.querySelector("#summary");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const backToTopButton = document.querySelector(".back-to-top");
const state = { cart: [] };
let products = [];

const formatPrice = (price) => `${new Intl.NumberFormat("ko-KR").format(price)}원`;

backToTopButton.addEventListener("click", () => {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
  window.scrollTo({ top: 0, behavior });
});

function updateBackToTopVisibility() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  backToTopButton.classList.toggle(
    "is-visible",
    scrollableHeight > 0 && window.scrollY >= scrollableHeight / 2
  );
}

window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
window.addEventListener("resize", updateBackToTopVisibility);
updateBackToTopVisibility();

function showMessage(text) {
  cartMessage.textContent = text;
}

function renderCart() {
  const rows = state.cart.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      throw new Error(`상품을 찾을 수 없습니다: ${item.productId}`);
    }

    const row = document.createElement("li");
    const productInfo = document.createElement("p");
    productInfo.className = "cart-item-info";

    const productName = document.createElement("span");
    productName.className = "cart-item-name";
    productName.textContent = product.name;

    const prices = document.createElement("span");
    prices.className = "cart-item-prices";
    if (product.price < product.originalPrice) {
      const originalPrice = document.createElement("del");
      originalPrice.textContent = formatPrice(product.originalPrice);
      prices.append(originalPrice);
    }

    const currentPrice = document.createElement("span");
    currentPrice.className = product.price < product.originalPrice
      ? "cart-item-price--sale"
      : "cart-item-price";
    currentPrice.textContent = formatPrice(product.price);
    prices.append(currentPrice);
    productInfo.append(productName, prices);

    const quantityLabel = document.createElement("label");
    const quantityInput = document.createElement("input");
    quantityInput.id = `cart-quantity-${product.id}`;
    quantityInput.type = "number";
    quantityInput.min = "1";
    quantityInput.max = "99";
    quantityInput.step = "1";
    quantityInput.value = String(item.quantity);
    quantityLabel.htmlFor = quantityInput.id;
    quantityLabel.textContent = `${product.name} 수량`;
    quantityInput.addEventListener("change", () => {
      update(() => setQuantity(state.cart, item.productId, Number(quantityInput.value)));
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "삭제";
    removeButton.addEventListener("click", () => {
      update(() => removeItem(state.cart, item.productId));
    });

    row.append(productInfo, quantityLabel, quantityInput, removeButton);
    return row;
  });

  cartList.replaceChildren(...rows);
  cartEmpty.hidden = state.cart.length > 0;
  const totals = summarize(state.cart, products);
  const discountText = totals.discount > 0
    ? ` · 할인 -${formatPrice(totals.discount)}`
    : "";
  cartSummary.textContent =
    `소계 ${formatPrice(totals.subtotal)}${discountText} · 배송비 ${formatPrice(totals.shipping)} · 합계 ${formatPrice(totals.payable)}`;

  const itemCount = state.cart.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = String(itemCount);
  cartLink.setAttribute("aria-label", `장바구니, ${itemCount}개`);
  updateBackToTopVisibility();
}

function update(change) {
  try {
    state.cart = change();
  } catch (error) {
    if (!(error instanceof RangeError)) {
      console.error("장바구니를 변경하는 중 오류가 발생했습니다.", error);
      throw error;
    }

    showMessage(`${error.message} (1~99 사이의 정수만 입력할 수 있습니다)`);
    renderCart();
    return false;
  }

  saveCart(localStorage, state.cart);
  showMessage("");
  renderCart();
  return true;
}

async function loadCartPage() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      showMessage(`상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`);
      return;
    }

    const productData = await response.json();
    if (!Array.isArray(productData)) {
      showMessage("상품 데이터 형식이 올바르지 않습니다.");
      return;
    }

    const validProducts = productData.filter(
      (product) => product && Number.isInteger(product.price) && product.price >= 0
    );
    products = applyPromotion(validProducts);
    const restoredCart = loadCart(localStorage, products);
    state.cart = restoredCart.cart;
    if (restoredCart.warning) {
      showMessage(restoredCart.warning);
    }
    renderCart();
  } catch (error) {
    console.error("장바구니를 불러오는 중 오류가 발생했습니다.", error);
    showMessage("장바구니를 불러오지 못했습니다.");
  }
}

loadCartPage();
