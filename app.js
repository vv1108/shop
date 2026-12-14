const productList = document.querySelector("#product-list");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const toast = document.querySelector(".toast");

const formatPrice = (price) => `${new Intl.NumberFormat("ko-KR").format(price)}원`;

function createProductCard(product) {
  const card = document.createElement("article");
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
  addButton.textContent = "장바구니 담기";

  bottom.append(price, addButton);
  info.append(id, name, bottom);
  card.append(art, info);
  return card;
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`상품 목록을 불러오지 못했습니다. (${response.status})`);
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      throw new Error("상품 목록의 형식이 올바르지 않습니다.");
    }

    productList.replaceChildren(...products.map(createProductCard));
  } catch (error) {
    console.error("상품 목록을 불러오는 중 오류가 발생했습니다.", error);
    const message = document.createElement("p");
    message.className = "error-message";
    message.textContent = "상품을 불러오지 못했어요. 페이지를 새로고침해 주세요.";
    productList.replaceChildren(message);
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
