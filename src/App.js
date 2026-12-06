import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { load as loadCashfree } from "@cashfreepayments/cashfree-js";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Instagram,
  Menu,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { CartDrawer } from "@/components/CartDrawer";
import { DynamicIslandToast } from "@/components/DynamicIslandToast";
import { FiltersSheet } from "@/components/FiltersSheet";
import { LookbookCarousel } from "@/components/LookbookCarousel";
import { MobileTabBar } from "@/components/MobileTabBar";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailPage } from "@/components/ProductDetailPage";
import { ProfileSheet } from "@/components/ProfileSheet";
import { QuickViewSheet } from "@/components/QuickViewSheet";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SizeSelectionSheet } from "@/components/SizeSelectionSheet";
import {
  APPLE_SHEET_EASE,
  EDITORIAL_EASE,
  HERO_LINE_STAGGER,
} from "@/constants/motion";
import {
  categories,
  formatPrice,
  navigation,
  normalizeStoreProduct,
  products as sampleProducts,
  productTypes,
} from "@/data/products";
import { API_BASE_URL } from "@/config/api";
import { useFlyToCart } from "@/hooks/useFlyToCart";
import "@/App.css";

const categoryFilterOptions = ["All", "Men", "Women", "Accessories", "Sale"];
const AURA_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aura-wordmark.svg`;

function parseProductRouteId(hash) {
  const match = String(hash || "").match(/^#?\/product\/(\d+)/);
  return match ? match[1] : null;
}

function StorefrontShell() {
  const [routeHash, setRouteHash] = useState(() =>
    typeof window !== "undefined" ? window.location.hash : "",
  );
  const [activeFilter, setActiveFilter] = useState("All");
  const [activeType, setActiveType] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [products, setProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogIsDemo, setCatalogIsDemo] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [subscribed, setSubscribed] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [paymentMode, setPaymentMode] = useState("cod");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [paymentReturnMessage, setPaymentReturnMessage] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [checkoutQuote, setCheckoutQuote] = useState(null);
  const [quoteMessage, setQuoteMessage] = useState("");
  const [isQuoting, setIsQuoting] = useState(false);

  const [sizeSheetProduct, setSizeSheetProduct] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [filtersSheetOpen, setFiltersSheetOpen] = useState(false);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState("home");

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const searchInputRef = useRef(null);

  const prefersReduced = useReducedMotion();
  const { cartIconRef, mobileCartIconRef, triggerFlyToCart } = useFlyToCart();

  const activeProductId = parseProductRouteId(routeHash);
  const isProductPage = Boolean(activeProductId);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/products?limit=100`);
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not load products.");
      }
      if (!Array.isArray(result.items)) {
        throw new Error("The product service returned an invalid catalog.");
      }
      const catalog = result.items.map(normalizeStoreProduct);
      setProducts(catalog);
      setCatalogIsDemo(false);
      setCatalogError("");
    } catch (error) {
      const endpoint = API_BASE_URL || `${window.location.origin}/api`;
      setCatalogError(
        error instanceof TypeError
          ? `Cannot reach the AURA API at ${endpoint}. Verify the backend is running and VITE_API_URL is configured.`
          : error instanceof Error
            ? error.message
            : "The live product catalog is unavailable.",
      );
      setProducts(sampleProducts.map((product) => ({ ...product, label: "DEMO" })));
      setCatalogIsDemo(true);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const showToast = useCallback((message, actionLabel = null, onAction = null) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const id = Date.now() + Math.random();
    setToast({ id, message, actionLabel, onAction });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setRouteHash(window.location.hash);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((product) => {
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Sale"
          ? product.oldPrice
          : product.category === activeFilter);
      const matchesType = activeType === "All" || product.type === activeType;
      const matchesSearch = product.name
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase());

      return matchesFilter && matchesType && matchesSearch;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeFilter, activeType, products, searchTerm, sortBy]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const cartShipping =
    checkoutQuote?.shipping ?? (cartTotal >= 2000 ? 0 : 79);
  const checkoutTotal =
    checkoutQuote?.total ?? cartTotal + cartShipping;

  useEffect(() => {
    if (!cart.length) {
      setCheckoutQuote(null);
      setQuoteMessage("");
      setIsQuoting(false);
      return undefined;
    }

    let active = true;
    setCheckoutQuote(null);
    setQuoteMessage("");
    setIsQuoting(true);
    fetch(`${API_BASE_URL}/api/checkout/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((item) => ({
          product_id: Number(item.id),
          size: item.size || "M",
          qty: item.quantity,
        })),
        coupon: appliedCoupon || null,
      }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.detail || "Could not verify price and stock.");
        }
        return result;
      })
      .then((result) => {
        if (!active) return;
        setCheckoutQuote(result);
        setQuoteMessage(
          appliedCoupon ? `Coupon ${appliedCoupon} applied.` : "",
        );
      })
      .catch((error) => {
        if (!active) return;
        setQuoteMessage(
          error instanceof Error
            ? error.message
            : "Could not verify price and stock.",
        );
      })
      .finally(() => {
        if (active) setIsQuoting(false);
      });

    return () => {
      active = false;
    };
  }, [cart, appliedCoupon]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const orderNo = url.searchParams.get("cashfree_order_id");
    if (!orderNo) return;

    url.searchParams.delete("cashfree_order_id");
    window.history.replaceState({}, "", url.toString());
    setPaymentReturnMessage("Verifying your payment...");

    fetch(
      `${API_BASE_URL}/api/payments/cashfree/orders/${encodeURIComponent(orderNo)}`,
    )
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.detail || "Could not verify payment status.");
        }
        if (result.status === "PAID") {
          setCart([]);
          setPaymentReturnMessage(`Payment received. Order ${result.order_no}.`);
        } else {
          setPaymentReturnMessage(
            `Payment for order ${result.order_no} is not confirmed yet. If your account was charged, please contact AURA support.`,
          );
        }
      })
      .catch((error) => {
        setPaymentReturnMessage(
          error instanceof Error
            ? error.message
            : "Could not verify payment status.",
        );
      });
  }, []);

  const navigateHome = useCallback((scrollTargetId = null) => {
    if (window.location.hash && window.location.hash !== "#/" && window.location.hash !== "#top") {
      window.location.hash = "#/";
      setRouteHash("#/");
    }
    if (scrollTargetId) {
      requestAnimationFrame(() => {
        document
          .getElementById(scrollTargetId)
          ?.scrollIntoView({ behavior: "smooth" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const navigateToProduct = useCallback((productId) => {
    const nextHash = `#/product/${productId}`;
    window.location.hash = nextHash;
    setRouteHash(nextHash);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, []);

  const showProducts = (filter) => {
    setActiveFilter(filter);
    setActiveType("All");
    setMobileMenuOpen(false);
    setActiveMobileTab("shop");
    navigateHome("new-arrivals");
  };

  const addToCart = useCallback(
    (product, size = product.defaultSize || "M") => {
      if (catalogIsDemo) return;

      setCart((currentCart) => {
        const existingItem = currentCart.find(
          (item) => item.id === product.id && (item.size || "M") === size,
        );

        if (existingItem) {
          return currentCart.map((item) =>
            item.id === product.id && (item.size || "M") === size
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }

        return [...currentCart, { ...product, size, quantity: 1 }];
      });
      setCheckoutMessage("");
    },
    [catalogIsDemo],
  );

  const triggerAddWithFlyAndToast = useCallback(
    (product, size, sourceElement) => {
      if (catalogIsDemo) return;

      const chosenSize = size || product.defaultSize || "M";
      triggerFlyToCart(sourceElement, () => {
        addToCart(product, chosenSize);
        showToast("Added to Bag", "View", () => setCartOpen(true));
      });
    },
    [addToCart, catalogIsDemo, showToast, triggerFlyToCart],
  );

  const handleQuickAdd = (product, event) => {
    const productImage = event?.currentTarget
      ?.closest(".product-image-wrap")
      ?.querySelector(".product-image");
    const availableSize =
      product.stockBySize &&
      product.stockBySize[product.defaultSize] > 0
        ? product.defaultSize
        : product.sizes?.find((size) => product.stockBySize?.[size] > 0);

    if (product.totalStock !== undefined && !availableSize) {
      showToast("This piece is currently sold out");
      return;
    }
    triggerAddWithFlyAndToast(
      product,
      availableSize || product.defaultSize || "M",
      productImage,
    );
  };

  const toggleFavorite = (productId) => {
    setFavorites((currentFavorites) => {
      const exists = currentFavorites.includes(productId);
      showToast(exists ? "Removed from Saved" : "Saved to Wishlist");
      return exists
        ? currentFavorites.filter((id) => id !== productId)
        : [...currentFavorites, productId];
    });
  };

  const removeFromCart = (productId, size) => {
    setCart((currentCart) =>
      currentCart.filter(
        (item) => !(item.id === productId && (item.size || "M") === (size || "M")),
      ),
    );
  };

  const updateCartQuantity = (productId, size, delta) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item.id === productId && (item.size || "M") === (size || "M")) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean),
    );
  };

  const handleCheckout = async (event) => {
    event.preventDefault();
    if (catalogIsDemo) {
      setCheckoutMessage("Checkout is disabled in demo preview.");
      return;
    }

    setIsCheckingOut(true);
    setCheckoutMessage("");
    const formData = new FormData(event.currentTarget);
    const address = {
      full_name: formData.get("full_name"),
      phone: formData.get("phone"),
      line1: formData.get("line1"),
      city: formData.get("city"),
      state: formData.get("state"),
      pincode: formData.get("pincode"),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/payments/cashfree/orders`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.id,
            size: item.size || "M",
            qty: item.quantity,
          })),
          address,
          email: formData.get("email"),
          payment_method: paymentMode,
          coupon: appliedCoupon || null,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Could not create your order.");
      }

      if (paymentMode === "cod") {
        setCart([]);
        setCartOpen(false);
        setPaymentReturnMessage(
          `Order ${result.order_no} placed. Payment is due on delivery. Total: ${formatPrice(result.total)}.`,
        );
        showToast(`Order ${result.order_no} placed`);
        return;
      }

      const cashfree = await loadCashfree({ mode: result.environment });
      if (!cashfree) {
        throw new Error("Cashfree checkout could not be loaded.");
      }
      const checkoutResult = await cashfree.checkout({
        paymentSessionId: result.payment_session_id,
        redirectTarget: "_self",
      });
      if (checkoutResult?.error) {
        throw new Error("Cashfree checkout could not be opened. Please try again.");
      }
    } catch (error) {
      setCheckoutMessage(
        error instanceof Error ? error.message : "Could not start checkout.",
      );
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleSelectMobileTab = (tabId) => {
    setActiveMobileTab(tabId);
    if (tabId === "home") {
      setSearchOpen(false);
      navigateHome();
    } else if (tabId === "shop") {
      setSearchOpen(false);
      navigateHome("new-arrivals");
    } else if (tabId === "search") {
      navigateHome();
      setSearchOpen(true);
    } else if (tabId === "bag") {
      setCartOpen(true);
    } else if (tabId === "profile") {
      setProfileSheetOpen(true);
    }
  };

  const isAnyOverlayOpen =
    cartOpen ||
    Boolean(sizeSheetProduct) ||
    Boolean(quickViewProduct) ||
    filtersSheetOpen ||
    profileSheetOpen;

  const activeFilterCount =
    (activeFilter !== "All" ? 1 : 0) +
    (activeType !== "All" ? 1 : 0) +
    (sortBy !== "featured" ? 1 : 0);

  return (
    <div className={`ios-viewport-stage${isAnyOverlayOpen ? " is-sheet-open" : ""}`}>
      <div
        className={`storefront app-shell-wrapper${isAnyOverlayOpen ? " is-scaled-back" : ""}${isProductPage ? " is-pdp-view" : ""}`}
        id="top"
        style={
          isAnyOverlayOpen && typeof window !== "undefined"
            ? {
                transformOrigin: `50% ${Math.round(window.scrollY + window.innerHeight * 0.4)}px`,
              }
            : undefined
        }
      >
        <div className="announcement">
          <span>Good things, delivered free over ₹1,999</span>
          <a
            href="#new-arrivals"
            onClick={(event) => {
              event.preventDefault();
              showProducts("All");
            }}
          >
            Find your next favourite <ArrowRight size={13} aria-hidden="true" />
          </a>
        </div>
        {paymentReturnMessage && (
          <div className="payment-return" role="status">
            {paymentReturnMessage}
          </div>
        )}

        <header className={`site-header${isScrolled ? " is-scrolled" : ""}`}>
          <button
            className="icon-button mobile-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <a
            className="wordmark wordmark-logo-link"
            href="#/"
            aria-label="AURA Fashion home"
            onClick={(event) => {
              event.preventDefault();
              setActiveMobileTab("home");
              navigateHome();
            }}
          >
            <img
              className="brand-logo brand-logo--light"
              src={AURA_LOGO_SRC}
              alt="AURA"
            />
          </a>

          <nav
            className={`main-nav${mobileMenuOpen ? " is-open" : ""}`}
            aria-label="Main navigation"
          >
            {navigation.map((item) => (
              <button
                className={
                  !isProductPage && activeFilter === item.filter
                    ? "nav-link is-active"
                    : "nav-link"
                }
                key={item.label}
                type="button"
                onClick={() => showProducts(item.filter)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              className={`icon-button${searchOpen ? " is-active" : ""}`}
              type="button"
              aria-label={searchOpen ? "Close search" : "Search products"}
              onClick={() => {
                setSearchOpen(!searchOpen);
                setSearchTerm("");
              }}
            >
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>
            <button
              className="icon-button account-button"
              type="button"
              aria-label="Account"
              onClick={() => setProfileSheetOpen(true)}
            >
              <UserRound size={20} />
            </button>
            <button
              className="icon-button bag-button"
              type="button"
              aria-label={`Shopping bag, ${cartCount} items`}
              onClick={() => setCartOpen(true)}
            >
              <span className="bag-icon" ref={cartIconRef} aria-hidden="true">
                <ShoppingBag size={20} />
              </span>
              <span className="bag-count">{cartCount}</span>
            </button>
          </div>
        </header>

        <AnimatePresence>
          {searchOpen && (
            <motion.form
              className="search-bar"
              role="search"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: APPLE_SHEET_EASE }}
              onSubmit={(event) => {
                event.preventDefault();
                showProducts("All");
              }}
            >
              <Search size={19} aria-hidden="true" />
              <input
                ref={searchInputRef}
                autoFocus
                aria-label="Search products"
                placeholder="Search tees, shirts, accessories..."
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setActiveFilter("All");
                }}
              />
              <span>{filteredProducts.length} pieces</span>
            </motion.form>
          )}
        </AnimatePresence>

        <main>
          {isProductPage ? (
            <ProductDetailPage
              productId={activeProductId}
              products={products}
              purchaseDisabled={catalogIsDemo}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onAddToBagWithSource={triggerAddWithFlyAndToast}
              onOpenSizeSheet={(product) => setSizeSheetProduct(product)}
              onOpenQuickView={(product) => setQuickViewProduct(product)}
              onBackHome={() => navigateHome("new-arrivals")}
              onNavigateProduct={navigateToProduct}
            />
          ) : (
            <>
              <section className="hero-section" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <p className="eyebrow">
                    <span className="eyebrow-dot" /> THE EVERYDAY EDIT — 01
                  </p>
                  <h1 id="hero-title">
                    <span className="hero-line-mask">
                      <motion.span
                        className="hero-line-inner"
                        initial={prefersReduced ? { y: 0 } : { y: "100%" }}
                        animate={{ y: 0 }}
                        transition={{
                          duration: 0.72,
                          delay: 0,
                          ease: EDITORIAL_EASE,
                        }}
                      >
                        A little
                      </motion.span>
                    </span>
                    <span className="hero-line-mask">
                      <motion.span
                        className="hero-line-inner"
                        initial={prefersReduced ? { y: 0 } : { y: "100%" }}
                        animate={{ y: 0 }}
                        transition={{
                          duration: 0.72,
                          delay: HERO_LINE_STAGGER,
                          ease: EDITORIAL_EASE,
                        }}
                      >
                        more <em>you.</em>
                      </motion.span>
                    </span>
                  </h1>
                  <motion.p
                    className="hero-description"
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.6,
                      delay: 0.24,
                      ease: EDITORIAL_EASE,
                    }}
                  >
                    Thoughtful pieces for wherever the day takes you. Made to wear
                    your way, on repeat.
                  </motion.p>
                  <button
                    className="button button-dark hero-cta-btn"
                    type="button"
                    onClick={() => showProducts("All")}
                  >
                    <span>Explore the edit</span>
                    <ArrowRight
                      size={16}
                      className="cta-arrow"
                      aria-hidden="true"
                    />
                  </button>
                  <div className="hero-note">
                    <span className="hero-note-line" />
                    <span>New season. Same good feeling.</span>
                  </div>
                </div>

                <LookbookCarousel />
              </section>

              <section
                className="category-section section-wrap"
                aria-labelledby="category-title"
              >
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">A GOOD PLACE TO START</p>
                    <h2 id="category-title">
                      Find your kind of <em>everyday.</em>
                    </h2>
                  </div>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => showProducts("All")}
                  >
                    Shop everything <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
                <div className="category-grid">
                  {categories.map((category, index) => (
                    <button
                      className={`category-card category-card-${index + 1}`}
                      key={category.title}
                      type="button"
                      onClick={() => showProducts(category.filter)}
                    >
                      <img src={category.image} alt="" loading="lazy" />
                      <span className="category-shade" />
                      <span className="category-copy">
                        <span>{category.subtitle}</span>
                        <strong>{category.title}</strong>
                      </span>
                      <span className="category-arrow" aria-hidden="true">
                        <ArrowUpRight size={19} />
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section
                className="products-section section-wrap"
                id="new-arrivals"
                aria-labelledby="products-title"
              >
                <div className="section-heading products-heading">
                  <div>
                    <p className="eyebrow">FRESH FROM THE STUDIO</p>
                    <h2 id="products-title">
                      {activeType !== "All"
                        ? activeType
                        : activeFilter === "All"
                          ? "New arrivals"
                          : `${activeFilter} edit`}
                    </h2>
                  </div>

                  <div className="products-controls-bar">
                    <SegmentedControl
                      options={categoryFilterOptions}
                      value={activeFilter}
                      onChange={(filter) => {
                        setActiveFilter(filter);
                        setActiveType("All");
                      }}
                      layoutId="category-segmented-pill"
                      ariaLabel="Filter products by category"
                    />
                    <button
                      type="button"
                      className={`filters-trigger-pill${activeFilterCount > 0 ? " has-active" : ""}`}
                      onClick={() => setFiltersSheetOpen(true)}
                    >
                      <SlidersHorizontal size={14} aria-hidden="true" />
                      <span>Filters</span>
                      {activeFilterCount > 0 && (
                        <span className="filters-trigger-badge">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                <div className="type-filter-row" aria-label="Filter by product type">
                  <button
                    className={
                      activeType === "All" ? "type-filter is-active" : "type-filter"
                    }
                    type="button"
                    aria-pressed={activeType === "All"}
                    onClick={() => setActiveType("All")}
                  >
                    All pieces
                  </button>
                  {productTypes.map((type) => (
                    <button
                      className={
                        activeType === type
                          ? "type-filter is-active"
                          : "type-filter"
                      }
                      key={type}
                      type="button"
                      aria-pressed={activeType === type}
                      onClick={() => {
                        setActiveFilter("All");
                        setActiveType(type);
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                {catalogIsDemo && (
                  <div className="catalog-demo-notice" role="status">
                    <p>
                      <strong>Demo preview — sample products only.</strong>{" "}
                      The live catalog is unavailable. These items cannot be
                      purchased; cart and checkout are disabled.
                    </p>
                    <details>
                      <summary>Connection details</summary>
                      <p>{catalogError}</p>
                    </details>
                    <button
                      className="text-link"
                      type="button"
                      onClick={loadCatalog}
                    >
                      Retry live catalog <ArrowRight size={15} />
                    </button>
                  </div>
                )}

                {catalogLoading ? (
                  <div className="empty-search" role="status">
                    Loading the latest pieces…
                  </div>
                ) : filteredProducts.length > 0 ? (
                  <div className="product-grid">
                    {filteredProducts.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={index}
                        isFavorite={favorites.includes(product.id)}
                        purchaseDisabled={catalogIsDemo}
                        onToggleFavorite={toggleFavorite}
                        onQuickAdd={handleQuickAdd}
                        onOpenQuickView={(p) => setQuickViewProduct(p)}
                        onOpenSizeSheet={(p) => setSizeSheetProduct(p)}
                        onNavigateProduct={navigateToProduct}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-search">
                    <p>No pieces found for “{searchTerm || activeType}”.</p>
                    <button
                      className="text-link"
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setActiveFilter("All");
                        setActiveType("All");
                        setSortBy("featured");
                      }}
                    >
                      Clear filters <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </section>

              <section
                className="editorial-section"
                aria-labelledby="editorial-title"
              >
                <div className="editorial-image">
                  <img
                    src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1500&q=85"
                    alt="A relaxed, layered AURA look"
                    loading="lazy"
                  />
                  <span className="editorial-image-note">
                    AURA / FIELD NOTES / 01
                  </span>
                </div>
                <div className="editorial-copy">
                  <p className="eyebrow">A NOTE ON GETTING DRESSED</p>
                  <h2 id="editorial-title">
                    Keep it
                    <br />
                    <em>uncomplicated.</em>
                  </h2>
                  <p>
                    The best outfits don&apos;t ask for much. A good layer, a
                    familiar favourite, and room to make it your own.
                  </p>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => showProducts("All")}
                  >
                    Meet the collection <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <img
                    className="editorial-mark-logo"
                    src={AURA_LOGO_SRC}
                    alt=""
                    aria-hidden="true"
                  />
                </div>
              </section>

              <section
                className="newsletter-section"
                aria-labelledby="newsletter-title"
              >
                <p className="eyebrow">NOTES FROM AURA</p>
                <h2 id="newsletter-title">
                  A good thing in your <em>inbox.</em>
                </h2>
                <p>New drops, thoughtful edits, and a little inspiration.</p>
                {subscribed ? (
                  <div className="subscribe-success" role="status">
                    You&apos;re on the list. Keep an eye on your inbox.
                  </div>
                ) : (
                  <form
                    className="newsletter-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      setSubscribed(true);
                      showToast("Subscribed to AURA Notes");
                    }}
                  >
                    <label className="visually-hidden" htmlFor="newsletter-email">
                      Email address
                    </label>
                    <input
                      id="newsletter-email"
                      type="email"
                      placeholder="Your email address"
                      required
                    />
                    <button type="submit" aria-label="Subscribe to the newsletter">
                      <ArrowRight size={19} />
                    </button>
                  </form>
                )}
                <span className="newsletter-footnote">
                  Just the good stuff. Unsubscribe anytime.
                </span>
              </section>
            </>
          )}
        </main>

        <footer
          className="site-footer bg-[#111111] text-[#e5e5e5]"
          id="about"
        >
          <div className="footer-main grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
            <div className="footer-brand flex flex-col items-start">
              <motion.a
                className="wordmark footer-wordmark wordmark-logo-link footer-logo-link"
                href="#/"
                aria-label="AURA Fashion home"
                onClick={(event) => {
                  event.preventDefault();
                  navigateHome();
                }}
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 0.9, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.8,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <img
                  className="brand-logo brand-logo--footer"
                  src={AURA_LOGO_SRC}
                  alt="AURA"
                />
              </motion.a>
              <a
                className="social-link"
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <Instagram size={18} />
              </a>
            </div>
            <div className="footer-links grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
              <div>
                <h3>Explore</h3>
                <button type="button" onClick={() => showProducts("All")}>
                  New in
                </button>
                <button type="button" onClick={() => showProducts("Men")}>
                  Men
                </button>
                <button type="button" onClick={() => showProducts("Women")}>
                  Women
                </button>
                <button type="button" onClick={() => showProducts("Accessories")}>
                  Accessories
                </button>
              </div>
              <div>
                <h3>Need a hand?</h3>
                <a href="mailto:hello@aurafashion.example">Contact us</a>
                <a href="#about">Shipping &amp; returns</a>
                <a href="#about">FAQs</a>
                <a href="#about">Privacy policy</a>
              </div>
            </div>
            <motion.p
              className="footer-quote text-center md:col-span-2"
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{
                duration: prefersReduced ? 0 : 0.8,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              EVERYDAY PIECES. A LITTLE MORE FEELING.
            </motion.p>
          </div>
          <div className="footer-bottom">
            <span>© 2026 AURA Fashion. Made for everyday.</span>
            <span>India · INR ₹</span>
          </div>
        </footer>
      </div>

      {/* Fixed Chrome & Overlays Outside Scaled App Wrapper */}
      <DynamicIslandToast
        toast={toast}
        onAction={() => {
          const action = toast?.onAction;
          setToast(null);
          action?.();
        }}
        onDismiss={() => setToast(null)}
      />

      <MobileTabBar
        activeTab={
          cartOpen
            ? "bag"
            : profileSheetOpen
              ? "profile"
              : searchOpen
                ? "search"
                : activeMobileTab
        }
        onSelectTab={handleSelectMobileTab}
        cartCount={cartCount}
        mobileCartIconRef={mobileCartIconRef}
        hidden={isProductPage}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        purchaseDisabled={catalogIsDemo}
        cart={cart}
        cartCount={cartCount}
        cartTotal={cartTotal}
        cartShipping={cartShipping}
        discount={checkoutQuote?.discount || 0}
        checkoutTotal={checkoutTotal}
        couponInput={couponInput}
        appliedCoupon={appliedCoupon}
        onCouponChange={setCouponInput}
        onApplyCoupon={() => {
          setAppliedCoupon(couponInput.trim().toUpperCase());
          setCheckoutQuote(null);
        }}
        onClearCoupon={() => {
          setAppliedCoupon("");
          setCouponInput("");
          setCheckoutQuote(null);
        }}
        couponMessage={quoteMessage}
        isQuoting={isQuoting}
        paymentMode={paymentMode}
        onChangePaymentMode={(mode) => {
          setPaymentMode(mode);
          setCheckoutMessage("");
        }}
        checkoutMessage={checkoutMessage}
        isCheckingOut={isCheckingOut}
        onRemoveFromCart={removeFromCart}
        onUpdateQuantity={updateCartQuantity}
        onCheckout={handleCheckout}
      />

      <SizeSelectionSheet
        product={sizeSheetProduct}
        open={Boolean(sizeSheetProduct)}
        purchaseDisabled={catalogIsDemo}
        onOpenChange={(open) => {
          if (!open) setSizeSheetProduct(null);
        }}
        onConfirmSize={(product, size, previewImg) => {
          triggerAddWithFlyAndToast(product, size, previewImg);
        }}
      />

      <QuickViewSheet
        product={quickViewProduct}
        open={Boolean(quickViewProduct)}
        purchaseDisabled={catalogIsDemo}
        onOpenChange={(open) => {
          if (!open) setQuickViewProduct(null);
        }}
        isFavorite={
          quickViewProduct ? favorites.includes(quickViewProduct.id) : false
        }
        onToggleFavorite={toggleFavorite}
        onAddToBag={(product, size, imgEl) => {
          triggerAddWithFlyAndToast(product, size, imgEl);
        }}
        onNavigateProduct={navigateToProduct}
      />

      <FiltersSheet
        open={filtersSheetOpen}
        onOpenChange={setFiltersSheetOpen}
        activeFilter={activeFilter}
        onChangeFilter={setActiveFilter}
        activeType={activeType}
        onChangeType={setActiveType}
        sortBy={sortBy}
        onChangeSort={setSortBy}
        resultCount={filteredProducts.length}
        onResetFilters={() => {
          setActiveFilter("All");
          setActiveType("All");
          setSortBy("featured");
          setSearchTerm("");
        }}
      />

      <ProfileSheet
        open={profileSheetOpen}
        onOpenChange={setProfileSheetOpen}
        products={products}
        favorites={favorites}
        subscribed={subscribed}
        cartCount={cartCount}
        onOpenBag={() => setCartOpen(true)}
        onNavigateProduct={navigateToProduct}
        onQuickAddFavorite={(item, event) => {
          const img = event?.currentTarget
            ?.closest(".profile-wishlist-item")
            ?.querySelector("img");
          triggerAddWithFlyAndToast(item, item.defaultSize || "M", img);
        }}
        onFavoriteIdsChange={setFavorites}
      />
    </div>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route path="*" element={<StorefrontShell />} />
        </Routes>
      </HashRouter>
    </MotionConfig>
  );
}

export default App;
