import { filterProducts } from "./search.js";
import { addItem } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";
import { applyPromotion, isPromotionActive } from "./pricing.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const count = document.querySelector("#count");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const heroScene = document.querySelector(".hero-scene");
const heroVideo = document.querySelector(".hero-video");
const mainVideo = document.querySelector("#main-video");
const videoControl = document.querySelector("#video-control");
const cartPrompt = document.querySelector("#cart-prompt");
const continueShoppingButton = document.querySelector("#cart-prompt-continue");
const goToCartButton = document.querySelector("#cart-prompt-go");
const toast = document.querySelector(".toast");
const backToTopButton = document.querySelector(".back-to-top");
const reviewsTrack = document.querySelector("#reviews-track");
const reviewControls = document.querySelectorAll("[data-review-direction]");
const promotionBanner = document.querySelector(".promotion-banner");
const state = { cart: [] };

const formatPrice = (price) => `${new Intl.NumberFormat("ko-KR").format(price)}원`;

if (reviewsTrack) {
  function updateReviewControls() {
    const maxScroll = Math.max(0, reviewsTrack.scrollWidth - reviewsTrack.clientWidth);
    reviewControls.forEach((button) => {
      button.disabled = Number(button.dataset.reviewDirection) < 0
        ? reviewsTrack.scrollLeft <= 1
        : reviewsTrack.scrollLeft >= maxScroll - 1;
    });
  }

  reviewControls.forEach((button) => {
    button.addEventListener("click", () => {
      const firstCard = reviewsTrack.querySelector(".review-card");
      if (!firstCard) return;

      const gap = Number.parseFloat(getComputedStyle(reviewsTrack).gap) || 0;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
      reviewsTrack.scrollBy({
        left: (firstCard.getBoundingClientRect().width + gap) * Number(button.dataset.reviewDirection),
        behavior,
      });
    });
  });

  reviewsTrack.addEventListener("scroll", updateReviewControls, { passive: true });
  window.addEventListener("resize", updateReviewControls);
  updateReviewControls();
}

function updateVideoControl() {
  const isPlaying = !mainVideo.paused;
  videoControl.textContent = isPlaying ? "❚❚" : "▶";
  videoControl.setAttribute("aria-label", isPlaying ? "영상 일시정지" : "영상 재생");
}

function handleVideoLoadedData() {
  heroVideo.classList.remove("is-error");
  heroVideo.classList.add("is-ready");
  heroScene.setAttribute("aria-hidden", "true");
  videoControl.hidden = false;
  updateVideoControl();
}

function handleVideoError() {
  heroVideo.classList.remove("is-ready");
  heroVideo.classList.add("is-error");
  heroScene.removeAttribute("aria-hidden");
  videoControl.hidden = true;
  console.warn("메인 영상을 불러오지 못해 가상 장면을 표시합니다.", mainVideo.error);
}

mainVideo.addEventListener("loadeddata", handleVideoLoadedData);
mainVideo.addEventListener("error", handleVideoError);

mainVideo.addEventListener("play", updateVideoControl);
mainVideo.addEventListener("pause", updateVideoControl);

videoControl.addEventListener("click", () => {
  if (mainVideo.paused) {
    mainVideo.play().catch((error) => {
      console.error("메인 영상을 재생하지 못했습니다.", error);
    });
  } else {
    mainVideo.pause();
  }
});

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  mainVideo.removeAttribute("autoplay");
  mainVideo.pause();
}

if (mainVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
  handleVideoLoadedData();
} else if (mainVideo.error) {
  handleVideoError();
}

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

  const priceGroup = document.createElement("div");
  priceGroup.className = "product-price-group";

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = formatPrice(product.price);

  if (product.price < product.originalPrice) {
    const originalPrice = document.createElement("del");
    originalPrice.className = "product-original-price";
    originalPrice.textContent = formatPrice(product.originalPrice);

    const saleBadge = document.createElement("span");
    saleBadge.className = "product-sale-badge";
    saleBadge.textContent = "10% 할인";
    price.classList.add("product-price--sale");
    priceGroup.append(originalPrice, price, saleBadge);
  } else {
    priceGroup.append(price);
  }

  const addButton = document.createElement("button");
  addButton.className = "add-button";
  addButton.type = "button";
  addButton.dataset.productId = product.id;
  addButton.dataset.productName = product.name;
  addButton.textContent = `담기`;

  bottom.append(priceGroup, addButton);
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
  let addedProductName = "";

  function showAddedToast() {
    toast.textContent = `${addedProductName}을(를) 장바구니에 담았어요.`;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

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

    const promotionDate = new Date();
    const catalogProducts = applyPromotion(originalProducts, promotionDate);
    if (promotionBanner) {
      promotionBanner.hidden = !isPromotionActive(promotionDate);
    }

    const restoredCart = loadCart(localStorage, catalogProducts);
    state.cart = restoredCart.cart;
    if (restoredCart.warning) {
      showMessage(restoredCart.warning, "error-message");
    }

    const searchInput = document.querySelector("#search");
    const resetButton = document.querySelector("#reset");

    continueShoppingButton.addEventListener("click", () => {
      cartPrompt.close();
      showAddedToast();
    });

    goToCartButton.addEventListener("click", () => {
      window.location.href = cartLink.href;
    });

    function renderCartCount() {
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
        renderCartCount();
        return false;
      }

      saveCart(localStorage, state.cart);
      showMessage("");
      renderCartCount();
      return true;
    }

    renderProducts(catalogProducts);
    renderCartCount();
    updateBackToTopVisibility();

    if (window.location.hash === "#products") {
      productList.scrollIntoView({ block: "start" });
    }

    searchInput.addEventListener("input", () => {
      const filteredProducts = filterProducts(catalogProducts, searchInput.value);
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
      renderProducts(catalogProducts);
    });

    productList.addEventListener("click", (event) => {
      const button = event.target.closest(".add-button");
      if (!button) return;

      const added = update(() => addItem(state.cart, button.dataset.productId, 1));
      if (!added) return;

      addedProductName = button.dataset.productName;
      cartPrompt.showModal();
    });
  } catch (error) {
    console.error("상품 데이터를 불러오는 중 오류가 발생했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.", "error-message");
  }
}

loadProducts();
