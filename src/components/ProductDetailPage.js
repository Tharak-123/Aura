import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Heart, Ruler, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { EDITORIAL_EASE } from "@/constants/motion";
import { formatPrice } from "@/data/products";
import { SegmentedControl } from "@/components/SegmentedControl";
import { ProductCard } from "@/components/ProductCard";

const pdpTabs = [
  { value: "overview", label: "Overview" },
  { value: "fabric", label: "Fabric & Care" },
  { value: "fit", label: "Sizing & Fit" },
];

export function ProductDetailPage({
  productId,
  products,
  purchaseDisabled = false,
  favorites,
  onToggleFavorite,
  onAddToBagWithSource,
  onOpenSizeSheet,
  onOpenQuickView,
  onBackHome,
  onNavigateProduct,
}) {
  const product = products.find((p) => String(p.id) === String(productId));
  const [selectedSize, setSelectedSize] = useState("M");
  const [activeTab, setActiveTab] = useState("overview");
  const [activeSlide, setActiveSlide] = useState(0);
  const heroImageRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!product) return;
    const firstAvailableSize = product.sizes?.find(
      (size) => product.stockBySize?.[size] > 0,
    );
    setSelectedSize(
      firstAvailableSize || product.defaultSize || product.sizes?.[0] || "M",
    );
    setActiveTab("overview");
    setActiveSlide(0);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [product]);

  if (!product) {
    return (
      <section className="section-wrap pdp-top-bar" role="status">
        <button type="button" className="pdp-back-btn" onClick={onBackHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to the edit</span>
        </button>
        <p>This piece is unavailable or has been removed.</p>
      </section>
    );
  }

  const images = [product.image, product.secondaryImage].filter(Boolean);
  const sizes = product.sizes || ["XS", "S", "M", "L", "XL"];
  const isFavorite = favorites.includes(product.id);
  const selectedSizeInStock =
    product.stockBySize === undefined || product.stockBySize[selectedSize] > 0;
  const canPurchase = selectedSizeInStock && !purchaseDisabled;

  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => (a.category === product.category ? -1 : 1) - (b.category === product.category ? -1 : 1))
    .slice(0, 4);

  const handleGalleryScroll = (event) => {
    const el = event.currentTarget;
    if (el.clientWidth > 0) {
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      if (idx !== activeSlide) setActiveSlide(idx);
    }
  };

  return (
    <div className="pdp-page">
      <div className="section-wrap pdp-top-bar">
        <button
          type="button"
          className="pdp-back-btn"
          onClick={onBackHome}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to the edit</span>
        </button>
        <span className="eyebrow pdp-breadcrumb">
          AURA / {product.category.toUpperCase()} / {product.type.toUpperCase()}
        </span>
      </div>

      <section className="section-wrap pdp-layout" aria-labelledby="pdp-title">
        <div className="pdp-gallery-column">
          <div
            className="pdp-gallery-track"
            onScroll={handleGalleryScroll}
          >
            {images.map((src, idx) => (
              <div key={src} className="pdp-gallery-slide">
                <img
                  ref={idx === 0 ? heroImageRef : undefined}
                  src={src}
                  alt={idx === 0 ? product.name : `${product.name} alternate view`}
                  className={idx === 0 ? "product-image pdp-main-img" : "pdp-main-img"}
                />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <div className="pdp-gallery-indicators" aria-hidden="true">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`pdp-gallery-dot${idx === activeSlide ? " is-active" : ""}`}
                />
              ))}
            </div>
          )}
        </div>

        <motion.div
          className="pdp-info-column"
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
        >
          <div className="pdp-header-meta">
            <p className="eyebrow">
              {product.category} · {product.type}
            </p>
            {product.label && <span className="pdp-badge">{product.label}</span>}
          </div>

          <h1 id="pdp-title" className="pdp-title">
            {product.name}
          </h1>

          <div className="pdp-price-row">
            <span className="pdp-price">{formatPrice(product.price)}</span>
            {product.oldPrice && (
              <del className="pdp-old-price">{formatPrice(product.oldPrice)}</del>
            )}
            <span className="pdp-tax-note">Inclusive of all taxes</span>
          </div>

          <div className="pdp-size-section">
            <div className="pdp-size-header">
              <span>Size: <strong>{selectedSize}</strong></span>
              <button
                type="button"
                className="pdp-size-guide-btn"
                onClick={() => onOpenSizeSheet(product)}
              >
                <Ruler size={13} aria-hidden="true" />
                <span>Size sheet</span>
              </button>
            </div>
            <div className="size-pill-grid">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`size-pill${selectedSize === size ? " is-selected" : ""}`}
                  aria-pressed={selectedSize === size}
                  disabled={product.stockBySize !== undefined && product.stockBySize[size] <= 0}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="pdp-inline-actions">
            <button
              type="button"
              className="button button-dark pdp-inline-add"
              disabled={!canPurchase}
              onClick={() =>
                onAddToBagWithSource(product, selectedSize, heroImageRef.current)
              }
            >
              <ShoppingBag size={16} aria-hidden="true" />
              <span>
                {purchaseDisabled
                  ? "Preview only"
                  : selectedSizeInStock
                    ? `Add to Bag · ${formatPrice(product.price)}`
                    : "Sold out"}
              </span>
            </button>
            <button
              type="button"
              className={`pdp-wishlist-btn${isFavorite ? " is-favorite" : ""}`}
              aria-label={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
              onClick={() => onToggleFavorite(product.id)}
            >
              <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="pdp-tabs-wrap">
            <SegmentedControl
              options={pdpTabs}
              value={activeTab}
              onChange={setActiveTab}
              layoutId="pdp-detail-tabs-pill"
              ariaLabel="Product details"
              className="segmented-full"
            />
            <div className="pdp-tab-content">
              {activeTab === "overview" && <p>{product.description}</p>}
              {activeTab === "fabric" && <p>{product.fabricCare}</p>}
              {activeTab === "fit" && <p>{product.fitNote}</p>}
            </div>
          </div>

          <div className="pdp-perks">
            <div>
              <Truck size={15} aria-hidden="true" />
              <span>Complimentary shipping over ₹1,999</span>
            </div>
            <div>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Easy 14-day studio exchanges & returns</span>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="section-wrap pdp-related-section" aria-labelledby="related-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">COMPLETE THE LOOK</p>
            <h2 id="related-title">You might also <em>wear.</em></h2>
          </div>
        </div>
        <div className="product-grid">
          {relatedProducts.map((item, idx) => (
            <ProductCard
              key={item.id}
              product={item}
              index={idx}
              isFavorite={favorites.includes(item.id)}
              purchaseDisabled={purchaseDisabled}
              onToggleFavorite={onToggleFavorite}
              onQuickAdd={(p, e) => {
                const img = e?.currentTarget
                  ?.closest(".product-image-wrap")
                  ?.querySelector(".product-image");
                onAddToBagWithSource(p, p.defaultSize || "M", img);
              }}
              onOpenQuickView={onOpenQuickView}
              onOpenSizeSheet={onOpenSizeSheet}
              onNavigateProduct={onNavigateProduct}
            />
          ))}
        </div>
      </section>

      {/* Sticky Frosted Glass Product Action Bar */}
      <div className="sticky-pdp-bar" role="region" aria-label="Quick purchase bar">
        <div className="sticky-pdp-bar-inner">
          <div className="sticky-pdp-meta">
            <span className="sticky-pdp-name">{product.name}</span>
            <div className="sticky-pdp-price-line">
              <strong>{formatPrice(product.price)}</strong>
              <span>· Size {selectedSize}</span>
            </div>
          </div>
          <button
            type="button"
            className="button button-dark sticky-pdp-cta"
            disabled={!canPurchase}
            onClick={() =>
              onAddToBagWithSource(product, selectedSize, heroImageRef.current)
            }
          >
          {purchaseDisabled
            ? "Preview only"
            : selectedSizeInStock
              ? "Add to Bag"
              : "Sold out"}
          </button>
        </div>
      </div>
    </div>
  );
}
