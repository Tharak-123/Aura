import { useCallback, useRef } from "react";

const bounceTimers = new WeakMap();

/**
 * Checks whether the user prefers reduced motion.
 */
export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Triggers a weighted 300ms scale pulse on the cart icon and its badge element,
 * safely restarting the animation if rapid items land consecutively.
 */
export function triggerCartBounce(
  targetElement,
  bounceClassName = "cart-bounce",
  bounceDuration = 300,
) {
  if (!targetElement || prefersReducedMotion()) return;

  const pulseElement = (el, className) => {
    if (!el) return;
    const existingTimer = bounceTimers.get(el);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    el.classList.remove(className);
    // Force reflow so consecutive landings restart the keyframe animation.
    void el.offsetWidth;
    el.classList.add(className);

    const timer = setTimeout(() => {
      el.classList.remove(className);
      bounceTimers.delete(el);
    }, bounceDuration);

    bounceTimers.set(el, timer);
  };

  pulseElement(targetElement, bounceClassName);

  const badge =
    targetElement.parentElement?.querySelector?.(".bag-count, .mobile-tab-badge") ||
    targetElement.querySelector?.(".bag-count, .mobile-tab-badge");
  if (badge) {
    pulseElement(badge, "bag-badge-pulse");
  }
}

/**
 * Resolves the active visible bag icon (mobile bottom tab bar on mobile,
 * header bag icon on desktop).
 */
function resolveTargetElement(cartIconRef, mobileCartIconRef) {
  const isMobileViewport =
    typeof window !== "undefined" && window.innerWidth <= 768;

  const isVisible = (el) => {
    if (!el || typeof el.getBoundingClientRect !== "function") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  if (isMobileViewport && isVisible(mobileCartIconRef?.current)) {
    return mobileCartIconRef.current;
  }

  if (isVisible(cartIconRef?.current)) {
    return cartIconRef.current;
  }

  if (isVisible(mobileCartIconRef?.current)) {
    return mobileCartIconRef.current;
  }

  return cartIconRef?.current || mobileCartIconRef?.current || null;
}

/**
 * Animates a cloned miniature of `sourceElement` into `targetElement`
 * using the native Web Animations API.
 *
 * Each invocation creates an independent fixed-position clone so rapid clicks
 * animate simultaneously without canceling one another.
 */
export function flyToCart({
  sourceElement,
  targetElement,
  onFinish,
  duration = 650,
  cloneClassName = "fly-to-cart-clone",
  bounceClassName = "cart-bounce",
} = {}) {
  const finishImmediately = () => {
    onFinish?.();
  };

  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    prefersReducedMotion()
  ) {
    finishImmediately();
    return null;
  }

  const imageElement =
    sourceElement?.tagName === "IMG"
      ? sourceElement
      : sourceElement?.querySelector?.("img") || sourceElement;

  if (
    !imageElement ||
    !targetElement ||
    typeof imageElement.getBoundingClientRect !== "function" ||
    typeof targetElement.getBoundingClientRect !== "function"
  ) {
    finishImmediately();
    return null;
  }

  const sourceRect = imageElement.getBoundingClientRect();
  const targetRect = targetElement.getBoundingClientRect();

  if (
    sourceRect.width <= 0 ||
    sourceRect.height <= 0 ||
    (targetRect.width <= 0 && targetRect.height <= 0)
  ) {
    finishImmediately();
    return null;
  }

  const clone = imageElement.cloneNode(true);
  clone.removeAttribute("id");
  clone.removeAttribute("loading");
  clone.setAttribute("aria-hidden", "true");
  clone.className = cloneClassName;
  clone.style.position = "fixed";
  clone.style.left = `${sourceRect.left}px`;
  clone.style.top = `${sourceRect.top}px`;
  clone.style.width = `${sourceRect.width}px`;
  clone.style.height = `${sourceRect.height}px`;
  clone.style.pointerEvents = "none";
  clone.style.zIndex = "9999";
  clone.style.margin = "0";

  if (typeof clone.animate !== "function") {
    finishImmediately();
    return null;
  }

  document.body.appendChild(clone);

  const startCenterX = sourceRect.left + sourceRect.width / 2;
  const startCenterY = sourceRect.top + sourceRect.height / 2;
  const targetCenterX = targetRect.left + targetRect.width / 2;
  const targetCenterY = targetRect.top + targetRect.height / 2;
  const deltaX = targetCenterX - startCenterX;
  const deltaY = targetCenterY - startCenterY;

  let animation;
  try {
    animation = clone.animate(
      [
        {
          transform: "translate3d(0, 0, 0) scale(1)",
          opacity: 1,
          offset: 0,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
        {
          transform: "translate3d(0, -25px, 0) scale(0.55)",
          opacity: 0.95,
          offset: 0.25,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)",
        },
        {
          opacity: 0.85,
          offset: 0.78,
        },
        {
          transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.15)`,
          opacity: 0,
          offset: 1,
        },
      ],
      {
        duration,
        fill: "forwards",
      },
    );
  } catch {
    if (clone.parentNode) {
      clone.remove();
    }
    finishImmediately();
    return null;
  }

  let settled = false;
  const removeClone = () => {
    if (clone.parentNode) {
      clone.remove();
    }
  };

  animation.onfinish = () => {
    if (settled) return;
    settled = true;
    removeClone();
    onFinish?.();
    triggerCartBounce(targetElement, bounceClassName);
  };

  animation.oncancel = () => {
    if (settled) return;
    settled = true;
    removeClone();
  };

  return animation;
}

/**
 * Reusable React hook providing refs for both desktop header and mobile bottom
 * tab bar cart icons, plus `triggerFlyToCart(sourceElement, onLand)`.
 */
export function useFlyToCart(options = {}) {
  const { duration, cloneClassName, bounceClassName } = options;
  const cartIconRef = useRef(null);
  const mobileCartIconRef = useRef(null);

  const triggerFlyToCart = useCallback(
    (sourceElement, onLand) =>
      flyToCart({
        sourceElement,
        targetElement: resolveTargetElement(cartIconRef, mobileCartIconRef),
        onFinish: onLand,
        duration,
        cloneClassName,
        bounceClassName,
      }),
    [duration, cloneClassName, bounceClassName],
  );

  return {
    cartIconRef,
    mobileCartIconRef,
    triggerFlyToCart,
  };
}
