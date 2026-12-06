import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { vi } from "vitest";

vi.mock(
  "react-router-dom",
  () => ({
    HashRouter: ({ children }) => children,
    Routes: ({ children }) => children,
    Route: ({ element }) => element,
  })
);

import App from "../App";
import { flyToCart } from "./useFlyToCart";
import { products as storefrontProducts } from "../data/products";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mockMatchMedia(reducedMotion = false) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

const testCatalog = storefrontProducts.map((product) => ({
  ...product,
  old_price: product.oldPrice,
  secondary_image: product.secondaryImage,
  default_size: product.defaultSize,
  stock_by_size: Object.fromEntries(product.sizes.map((size) => [size, 5])),
}));

describe("flyToCart", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(false);
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  test("clones product image, animates via WAAPI to cart center, cleans up and bounces on finish", () => {
    const sourceImg = document.createElement("img");
    sourceImg.src = "https://example.com/tee.jpg";
    sourceImg.alt = "Tee";
    sourceImg.className = "product-image";
    sourceImg.getBoundingClientRect = () => ({
      left: 100,
      top: 400,
      width: 200,
      height: 260,
      right: 300,
      bottom: 660,
    });

    const targetIcon = document.createElement("span");
    targetIcon.className = "bag-icon";
    targetIcon.getBoundingClientRect = () => ({
      left: 900,
      top: 20,
      width: 20,
      height: 20,
      right: 920,
      bottom: 40,
    });

    document.body.appendChild(sourceImg);
    document.body.appendChild(targetIcon);

    const animateCalls = [];
    const origCloneNode = sourceImg.cloneNode.bind(sourceImg);
    vi.spyOn(sourceImg, "cloneNode").mockImplementation((deep) => {
      const clone = origCloneNode(deep);
      clone.animate = vi.fn((keyframes, options) => {
        const anim = {
          keyframes,
          options,
          onfinish: null,
          oncancel: null,
        };
        animateCalls.push(anim);
        return anim;
      });
      return clone;
    });

    const onFinish = vi.fn();
    flyToCart({
      sourceElement: sourceImg,
      targetElement: targetIcon,
      onFinish,
    });

    const clones = document.body.querySelectorAll(".fly-to-cart-clone");
    expect(clones).toHaveLength(1);

    const clone = clones[0];
    expect(clone.src).toBe("https://example.com/tee.jpg");
    expect(clone.style.position).toBe("fixed");
    expect(clone.style.pointerEvents).toBe("none");
    expect(Number(clone.style.zIndex)).toBeGreaterThanOrEqual(9999);
    expect(clone.style.left).toBe("100px");
    expect(clone.style.top).toBe("400px");
    expect(clone.style.width).toBe("200px");
    expect(clone.style.height).toBe("260px");

    // Start center: (200, 530); target center: (910, 30) => delta: (710, -500)
    expect(animateCalls).toHaveLength(1);
    const { keyframes } = animateCalls[0];
    expect(keyframes[0].transform).toBe("translate3d(0, 0, 0) scale(1)");
    expect(keyframes[1].transform).toBe("translate3d(0, -25px, 0) scale(0.55)");
    expect(keyframes[keyframes.length - 1]).toEqual(
      expect.objectContaining({
        transform: "translate3d(710px, -500px, 0) scale(0.15)",
        opacity: 0,
      }),
    );

    expect(onFinish).not.toHaveBeenCalled();

    animateCalls[0].onfinish();

    expect(document.body.querySelectorAll(".fly-to-cart-clone")).toHaveLength(0);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(targetIcon.classList.contains("cart-bounce")).toBe(true);

    vi.advanceTimersByTime(300);
    expect(targetIcon.classList.contains("cart-bounce")).toBe(false);
  });

  test("supports rapid simultaneous clicks without canceling each other", () => {
    const img1 = document.createElement("img");
    img1.src = "https://example.com/shirt.jpg";
    img1.getBoundingClientRect = () => ({ left: 50, top: 300, width: 100, height: 120 });

    const img2 = document.createElement("img");
    img2.src = "https://example.com/shoes.jpg";
    img2.getBoundingClientRect = () => ({ left: 250, top: 300, width: 100, height: 120 });

    const target = document.createElement("span");
    target.getBoundingClientRect = () => ({ left: 800, top: 20, width: 20, height: 20 });

    document.body.append(img1, img2, target);

    const anims = [];
    [img1, img2].forEach((img) => {
      const origClone = img.cloneNode.bind(img);
      vi.spyOn(img, "cloneNode").mockImplementation((deep) => {
        const clone = origClone(deep);
        clone.animate = vi.fn(() => {
          const anim = { onfinish: null, oncancel: null };
          anims.push(anim);
          return anim;
        });
        return clone;
      });
    });

    const onFinish = vi.fn();
    flyToCart({ sourceElement: img1, targetElement: target, onFinish });
    flyToCart({ sourceElement: img2, targetElement: target, onFinish });

    const clones = document.body.querySelectorAll(".fly-to-cart-clone");
    expect(clones).toHaveLength(2);
    expect(clones[0].src).toBe("https://example.com/shirt.jpg");
    expect(clones[1].src).toBe("https://example.com/shoes.jpg");

    anims[0].onfinish();
    expect(document.body.querySelectorAll(".fly-to-cart-clone")).toHaveLength(1);
    expect(onFinish).toHaveBeenCalledTimes(1);

    anims[1].onfinish();
    expect(document.body.querySelectorAll(".fly-to-cart-clone")).toHaveLength(0);
    expect(onFinish).toHaveBeenCalledTimes(2);
    expect(target.classList.contains("cart-bounce")).toBe(true);
  });

  test("skips animation and updates cart immediately when prefers-reduced-motion is reduce", () => {
    mockMatchMedia(true);

    const img = document.createElement("img");
    img.src = "https://example.com/tee.jpg";
    img.getBoundingClientRect = () => ({ left: 50, top: 300, width: 100, height: 120 });

    const target = document.createElement("span");
    target.getBoundingClientRect = () => ({ left: 800, top: 20, width: 20, height: 20 });

    document.body.append(img, target);

    const onFinish = vi.fn();
    const anim = flyToCart({ sourceElement: img, targetElement: target, onFinish });

    expect(anim).toBeNull();
    expect(document.body.querySelectorAll(".fly-to-cart-clone")).toHaveLength(0);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(target.classList.contains("cart-bounce")).toBe(false);
  });
});

describe("Storefront fly-to-cart integration", () => {
  let container;
  let root;

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(false);
    vi.stubGlobal(
      "fetch",
      vi.fn((url) => Promise.resolve({
        ok: true,
        json: () =>
          String(url).includes("/checkout/quote")
            ? {
                items: [],
                subtotal: 899,
                discount: 0,
                shipping: 79,
                total: 978,
                coupon: null,
              }
            : { items: testCatalog, total: testCatalog.length },
      })),
    );
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("animates specific product miniature and increments bag count on finish", async () => {
    const activeAnimations = [];
    const origAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = vi.fn(function (keyframes, options) {
      const anim = { keyframes, options, onfinish: null, oncancel: null };
      activeAnimations.push(anim);
      return anim;
    });

    act(() => {
      root.render(<App />);
    });
    await act(async () => {
      for (let turn = 0; turn < 10; turn += 1) {
        await Promise.resolve();
      }
    });

    const bagIcon = container.querySelector(".bag-icon");
    const bagCount = container.querySelector(".bag-count");
    const productImages = container.querySelectorAll(".product-image");
    const addButtons = container.querySelectorAll(".quick-add");

    expect(bagCount.textContent).toBe("0");

    bagIcon.getBoundingClientRect = () => ({
      left: 1100,
      top: 28,
      width: 20,
      height: 20,
    });
    productImages[0].getBoundingClientRect = () => ({
      left: 60,
      top: 500,
      width: 280,
      height: 368,
    });
    productImages[1].getBoundingClientRect = () => ({
      left: 360,
      top: 500,
      width: 280,
      height: 368,
    });

    act(() => {
      addButtons[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
      addButtons[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const clones = document.body.querySelectorAll(".fly-to-cart-clone");
    expect(clones).toHaveLength(2);
    expect(clones[0].src).toBe(productImages[0].src);
    expect(clones[1].src).toBe(productImages[1].src);
    expect(bagCount.textContent).toBe("0");

    act(() => {
      activeAnimations[0].onfinish();
    });
    expect(bagCount.textContent).toBe("1");
    expect(bagIcon.classList.contains("cart-bounce")).toBe(true);

    act(() => {
      activeAnimations[1].onfinish();
    });
    expect(bagCount.textContent).toBe("2");
    expect(document.body.querySelectorAll(".fly-to-cart-clone")).toHaveLength(0);

    HTMLElement.prototype.animate = origAnimate;
  });
});
