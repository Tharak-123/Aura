import React, { act } from "react";
import { createRoot } from "react-dom/client";

jest.mock(
  "react-router-dom",
  () => ({
    HashRouter: ({ children }) => children,
    Routes: ({ children }) => children,
    Route: ({ element }) => element,
  }),
  { virtual: true },
);

import App from "./App";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mockMatchMedia(reducedMotion = true) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
}

describe("AURA iOS UI & Motion System", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.useFakeTimers();
    mockMatchMedia(true);
    window.sessionStorage.clear();
    window.location.hash = "#/";
    window.scrollTo = jest.fn();
    Object.defineProperty(window, "scrollY", {
      writable: true,
      configurable: true,
      value: 0,
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    document.body.innerHTML = "";
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test("header becomes scroll-aware frosted bar when scrolled past threshold", () => {
    act(() => {
      root.render(<App />);
    });

    const header = container.querySelector(".site-header");
    expect(header.classList.contains("is-scrolled")).toBe(false);

    act(() => {
      window.scrollY = 48;
      window.dispatchEvent(new Event("scroll"));
    });

    expect(header.classList.contains("is-scrolled")).toBe(true);
  });

  test("renders mobile bottom tab bar, segmented controls, lookbook carousel, and Dynamic Island toast", async () => {
    act(() => {
      root.render(<App />);
    });

    const mobileTabs = container.querySelectorAll(".mobile-tab-item");
    expect(mobileTabs).toHaveLength(5);
    expect(Array.from(mobileTabs).map((el) => el.textContent.trim())).toEqual([
      "Home",
      "Shop",
      "Search",
      "Bag",
      "Profile",
    ]);

    const segmentedTabs = container.querySelectorAll(".ios-segmented-item");
    expect(segmentedTabs.length).toBeGreaterThanOrEqual(5);

    const womenTab = Array.from(segmentedTabs).find(
      (btn) => btn.textContent.trim() === "Women",
    );
    act(() => {
      womenTab.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(container.querySelector("#products-title").textContent).toBe("Women edit");

    const nextLookBtn = container.querySelector('[aria-label="Next look"]');
    expect(
      container.querySelector(".lookbook-counter").getAttribute("aria-label"),
    ).toBe("Slide 01 of 04");
    act(() => {
      nextLookBtn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(
      container.querySelector(".lookbook-counter").getAttribute("aria-label"),
    ).toBe("Slide 02 of 04");

    const quickAddBtn = container.querySelector(".quick-add");
    act(() => {
      quickAddBtn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const toast = container.querySelector(".dynamic-island-toast");
    expect(toast).not.toBeNull();
    expect(toast.textContent).toContain("Added to Bag");
    expect(toast.textContent).toContain("View");

    await act(async () => {
      jest.advanceTimersByTime(2500);
      await Promise.resolve();
    });
    await act(async () => {
      jest.advanceTimersByTime(100);
      await Promise.resolve();
    });
    expect(container.querySelector(".dynamic-island-toast")).toBeNull();
  });

  test("navigates to product detail page with sticky action bar and segmented tabs", () => {
    act(() => {
      root.render(<App />);
    });

    const firstTitleBtn = container.querySelector(".product-title-link");
    act(() => {
      firstTitleBtn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(window.location.hash).toBe("#/product/1");
    expect(container.querySelector("#pdp-title").textContent).toBe(
      "Everyday Heavyweight Tee",
    );
    expect(container.querySelector(".sticky-pdp-bar")).not.toBeNull();
    expect(container.querySelector(".sticky-pdp-cta").textContent).toBe(
      "Add to Bag",
    );

    const fabricTab = Array.from(
      container.querySelectorAll(".pdp-tabs-wrap .ios-segmented-item"),
    ).find((btn) => btn.textContent.trim() === "Fabric & Care");
    act(() => {
      fabricTab.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(container.querySelector(".pdp-tab-content").textContent).toContain(
      "Organic Cotton",
    );
  });

  test("opens bottom sheets and scales down background wrapper", () => {
    act(() => {
      root.render(<App />);
    });

    const wrapper = container.querySelector(".app-shell-wrapper");
    expect(wrapper.classList.contains("is-scaled-back")).toBe(false);

    const sizeTrigger = container.querySelector(".size-select-trigger");
    act(() => {
      sizeTrigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(wrapper.classList.contains("is-scaled-back")).toBe(true);
    const sheetTitle = document.body.querySelector(".ios-sheet-title");
    expect(sheetTitle).not.toBeNull();
    expect(sheetTitle.textContent).toBe("Everyday Heavyweight Tee");

    const addSizeBtn = document.body.querySelector(".sheet-primary-cta");
    act(() => {
      addSizeBtn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.querySelector(".bag-count").textContent).toBe("1");
    expect(wrapper.classList.contains("is-scaled-back")).toBe(false);
  });

  test("renders aura-logo.jpg in header and footer", () => {
    act(() => {
      root.render(<App />);
    });

    const headerLogo = container.querySelector(".site-header .brand-logo--light");
    const footerLogo = container.querySelector(".site-footer .brand-logo--dark");

    expect(headerLogo).not.toBeNull();
    expect(headerLogo.getAttribute("src")).toContain("/assets/aura-logo.jpg");
    expect(footerLogo).not.toBeNull();
    expect(footerLogo.getAttribute("src")).toContain("/assets/aura-logo.jpg");
    expect(container.querySelector(".color-section")).toBeNull();
    expect(container.querySelector(".intro-splash")).toBeNull();
  });
});
