import { filterProducts } from "./search.js";
import { addItem, removeItem, setQuantity, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const count = document.querySelector("#count");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const toast = document.querySelector(".toast");
const cartList = document.querySelector("#cart");
const cartSummary = document.querySelector("#summary");
const state = { cart: [] };

const formatPrice = (price) => `${new Intl.NumberFormat("ko-KR").format(price)}원`;

function createProductCard(product) {
  const card = document.createElement("li");
  card.className = "product-card";

  const art = document.createElement("div");
  art.className = "product-art";

  const image = document.createElement("img");
  image.src = product.image;
  image.alt = `${product.name} 상품 사진`;
  image.loading = "lazy";
  art.append(image);

  const info = document.createElement("div");
  info.className = "product-info";

  const id = document.createElement("p");
  id.className = "product-id";
  id.textContent = product.id;

  const name = document.createElement("h3");
  name.textContent = product.name;

  const bottom = document.createElement("div");
  bottom.className = "product-bottom";

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = formatPrice(product.price);

  const addButton = document.createElement("button");
  addButton.className = "add-button";
  addButton.type = "button";
  addButton.dataset.productId = product.id;
  addButton.dataset.productName = product.name;
  addButton.textContent = `담기`;

  bottom.append(price, addButton);
  info.append(id, name, bottom);
  card.append(art, info);
  return card;
}

function showMessage(text, className = "") {
  message.className = className;
  message.textContent = text;
}

function renderProducts(productsToRender) {
  productList.replaceChildren(...productsToRender.map(createProductCard));
  count.textContent = `상품 ${productsToRender.length}개`;
}

async function loadProducts() {
  let toastTimer;

  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      showMessage(`상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`, "error-message");
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      showMessage("상품 데이터 형식이 올바르지 않습니다.", "error-message");
      return;
    }

    const originalProducts = products.filter(
      (product) => product && Number.isInteger(product.price) && product.price >= 0
    );
    if (originalProducts.length === 0) {
      showMessage("등록된 상품이 없습니다.", "loading-message");
    } else {
      showMessage("");
    }

    const restoredCart = loadCart(localStorage, originalProducts);
    state.cart = restoredCart.cart;
    if (restoredCart.warning) {
      showMessage(restoredCart.warning, "error-message");
    }

    const searchInput = document.querySelector("#search");
    const resetButton = document.querySelector("#reset");

    function renderCart() {
      const cartRows = state.cart.map((item) => {
        const product = originalProducts.find((product) => product.id === item.productId);
        const row = document.createElement("li");

        const productInfo = document.createElement("p");
        productInfo.textContent = `${product.name} · ${formatPrice(product.price)}`;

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
        removeButton.textContent = `삭제`;
        removeButton.addEventListener("click", () => {
          update(() => removeItem(state.cart, item.productId));
        });

        row.append(productInfo, quantityLabel, quantityInput, removeButton);
        return row;
      });

      cartList.replaceChildren(...cartRows);
      const totals = summarize(state.cart, originalProducts);
      const emptyMessage = state.cart.length === 0 ? "장바구니가 비어 있습니다. " : "";
      cartSummary.textContent =
        `${emptyMessage}소계 ${formatPrice(totals.subtotal)} · 배송비 ${formatPrice(totals.shipping)} · 합계 ${formatPrice(totals.payable)}`;

      const itemCount = state.cart.reduce((total, item) => total + item.quantity, 0);
      cartCount.textContent = String(itemCount);
      cartLink.setAttribute("aria-label", `장바구니, ${itemCount}개`);
    }

    function update(change) {
      try {
        state.cart = change();
      } catch (error) {
        if (!(error instanceof RangeError)) {
          console.error("장바구니를 변경하는 중 오류가 발생했습니다.", error);
          throw error;
        }

        showMessage(
          `${error.message} (1~99 사이의 정수만 입력할 수 있습니다)`,
          "error-message"
        );
        renderCart();
        return false;
      }

      saveCart(localStorage, state.cart);
      showMessage("");
      renderCart();
      return true;
    }

    renderProducts(originalProducts);
    renderCart();

    searchInput.addEventListener("input", () => {
      const filteredProducts = filterProducts(originalProducts, searchInput.value);
      if (filteredProducts.length === 0) {
        showMessage("검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.", "loading-message");
      } else {
        showMessage("");
      }
      renderProducts(filteredProducts);
    });

    resetButton.addEventListener("click", () => {
      searchInput.value = "";
      showMessage("");
      renderProducts(originalProducts);
    });

    productList.addEventListener("click", (event) => {
      const button = event.target.closest(".add-button");
      if (!button) return;

      const added = update(() => addItem(state.cart, button.dataset.productId, 1));
      if (!added) return;

      toast.textContent = `${button.dataset.productName}을(를) 장바구니에 담았어요.`;
      toast.classList.add("is-visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
    });
  } catch (error) {
    console.error("상품 데이터를 불러오는 중 오류가 발생했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.", "error-message");
  }
}

loadProducts();
