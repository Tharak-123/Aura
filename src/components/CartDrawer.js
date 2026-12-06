import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { APPLE_SHEET_EASE } from "@/constants/motion";
import { formatPrice, paymentModes } from "@/data/products";

export function CartDrawer({
  open,
  onClose,
  purchaseDisabled = false,
  cart,
  cartCount,
  cartTotal,
  cartShipping,
  discount,
  checkoutTotal,
  couponInput,
  appliedCoupon,
  onCouponChange,
  onApplyCoupon,
  onClearCoupon,
  couponMessage,
  isQuoting,
  paymentMode,
  onChangePaymentMode,
  checkoutMessage,
  isCheckingOut,
  onRemoveFromCart,
  onUpdateQuantity,
  onCheckout,
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const isMobile =
    typeof window !== "undefined" && window.innerWidth <= 640;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={
            prefersReduced
              ? { duration: 0.01 }
              : { duration: 0.34, ease: APPLE_SHEET_EASE }
          }
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.aside
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: "100%" }
                  : { x: "100%" }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : isMobile
                  ? { y: 0 }
                  : { x: 0 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: "100%" }
                  : { x: "100%" }
            }
            transition={
              prefersReduced
                ? { duration: 0.01 }
                : { duration: 0.42, ease: APPLE_SHEET_EASE }
            }
          >
            <div className="cart-drawer-handle" aria-hidden="true" />
            <div className="drawer-header">
              <div>
                <p className="eyebrow">YOUR GOOD FINDS</p>
                <h2 id="cart-title">
                  Your bag <span>({cartCount})</span>
                </h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close shopping bag"
                onClick={onClose}
              >
                <X size={21} />
              </button>
            </div>

            {purchaseDisabled ? (
              <div className="cart-empty" role="status">
                <ShoppingBag size={30} strokeWidth={1.3} />
                <p>
                  Demo preview only. Sample products cannot be added to your bag
                  or checked out.
                </p>
                <button
                  className="button button-dark"
                  type="button"
                  onClick={onClose}
                >
                  Continue browsing <ArrowRight size={15} />
                </button>
              </div>
            ) : cart.length === 0 ? (
              <div className="cart-empty">
                <ShoppingBag size={30} strokeWidth={1.3} />
                <p>Your bag is taking a little breather.</p>
                <button
                  className="button button-dark"
                  type="button"
                  onClick={onClose}
                >
                  Find something good <ArrowRight size={15} />
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => {
                    const itemKey = `${item.id}-${item.size || "default"}`;
                    return (
                      <div className="cart-item" key={itemKey}>
                        <img src={item.image} alt="" />
                        <div className="cart-item-info">
                          <span className="product-category">
                            {item.category}
                            {item.size ? ` · Size ${item.size}` : ""}
                          </span>
                          <h3>{item.name}</h3>
                          <div className="cart-qty-row">
                            <div className="cart-qty-stepper" aria-label="Quantity">
                              <button
                                type="button"
                                className="cart-qty-btn"
                                aria-label={`Decrease quantity of ${item.name}`}
                                onClick={() =>
                                  onUpdateQuantity(item.id, item.size, -1)
                                }
                              >
                                <Minus size={12} />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                type="button"
                                className="cart-qty-btn"
                                aria-label={`Increase quantity of ${item.name}`}
                                onClick={() =>
                                  onUpdateQuantity(item.id, item.size, 1)
                                }
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                            <button
                              className="remove-item"
                              type="button"
                              onClick={() => onRemoveFromCart(item.id, item.size)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <strong>{formatPrice(item.price * item.quantity)}</strong>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>{formatPrice(cartTotal)}</strong>
                  </div>
                  <div>
                    <span>Shipping</span>
                    <strong>
                      {cartShipping === 0 ? "Free" : formatPrice(cartShipping)}
                    </strong>
                  </div>
                  {discount > 0 && (
                    <div className="cart-discount-row">
                      <span>Discount</span>
                      <strong>-{formatPrice(discount)}</strong>
                    </div>
                  )}
                  <div className="cart-total">
                    <span>Total</span>
                    <strong>{formatPrice(checkoutTotal)}</strong>
                  </div>
                  <p>Free shipping on orders over ₹1,999.</p>
                  <div className="coupon-entry">
                    <label htmlFor="cart-coupon">Promo code</label>
                    <div className="coupon-entry-row">
                      <input
                        id="cart-coupon"
                        autoComplete="off"
                        maxLength={32}
                        value={couponInput}
                        onChange={(event) => onCouponChange(event.target.value)}
                        placeholder="Enter code"
                      />
                      <button
                        type="button"
                        onClick={onApplyCoupon}
                        disabled={isQuoting || !couponInput.trim()}
                      >
                        {isQuoting ? "Checking..." : "Apply"}
                      </button>
                      {appliedCoupon && (
                        <button
                          className="coupon-remove"
                          type="button"
                          onClick={onClearCoupon}
                          disabled={isQuoting}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {couponMessage && (
                      <p className="coupon-message" role="status">{couponMessage}</p>
                    )}
                  </div>
                  <fieldset className="payment-methods">
                    <legend>Payment method</legend>
                    {paymentModes.map((mode) => (
                      <label
                        className={`payment-option${paymentMode === mode.value ? " is-selected" : ""}`}
                        key={mode.value}
                      >
                        <input
                          type="radio"
                          name="paymentMode"
                          value={mode.value}
                          checked={paymentMode === mode.value}
                          onChange={() => onChangePaymentMode(mode.value)}
                        />
                        {mode.label}
                      </label>
                    ))}
                  </fieldset>
                  <form className="checkout-form" onSubmit={onCheckout}>
                    <div className="checkout-fields">
                      <label>
                        Full name
                        <input
                          autoComplete="name"
                          maxLength={60}
                          minLength={2}
                          name="full_name"
                          required
                        />
                      </label>
                      <label>
                        Email
                        <input
                          autoComplete="email"
                          name="email"
                          required
                          type="email"
                        />
                      </label>
                      <label>
                        Phone
                        <input
                          autoComplete="tel"
                          inputMode="tel"
                          maxLength={15}
                          minLength={10}
                          name="phone"
                          required
                          type="tel"
                        />
                      </label>
                      <label>
                        Delivery address
                        <input
                          autoComplete="street-address"
                          minLength={5}
                          name="line1"
                          required
                        />
                      </label>
                      <div className="checkout-field-row">
                        <label>
                          City
                          <input autoComplete="address-level2" name="city" required />
                        </label>
                        <label>
                          State
                          <input autoComplete="address-level1" name="state" required />
                        </label>
                        <label>
                          PIN code
                          <input
                            autoComplete="postal-code"
                            inputMode="numeric"
                            maxLength={10}
                            minLength={5}
                            name="pincode"
                            required
                          />
                        </label>
                      </div>
                    </div>
                    {checkoutMessage && (
                      <p className="checkout-message" role="alert">
                        {checkoutMessage}
                      </p>
                    )}
                    <button
                      className="button button-dark checkout-button"
                      disabled={isCheckingOut}
                      type="submit"
                    >
                      {isCheckingOut
                        ? "Starting secure checkout..."
                        : "Continue to checkout"}
                      {!isCheckingOut && <ArrowRight size={16} />}
                    </button>
                    <p className="secure-payment-note">
                      Online payments are securely processed by Cashfree.
                    </p>
                  </form>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

