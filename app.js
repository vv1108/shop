import { filterProducts } from "./search.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const toast = document.querySelector(".toast");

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
}

async function loadProducts() {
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

    const searchInput = document.querySelector("#search");
    const resetButton = document.querySelector("#reset");

    renderProducts(originalProducts);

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
  } catch (error) {
    console.error("상품 데이터를 불러오는 중 오류가 발생했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.", "error-message");
  }
}

let itemCount = 0;
let toastTimer;

productList.addEventListener("click", (event) => {
  const button = event.target.closest(".add-button");
  if (!button) return;

  itemCount += 1;
  cartCount.textContent = String(itemCount);
  cartLink.setAttribute("aria-label", `장바구니, ${itemCount}개`);
  toast.textContent = `${button.dataset.productName}을(를) 장바구니에 담았어요.`;
  toast.classList.add("is-visible");

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
});

loadProducts();
