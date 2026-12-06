import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import { IOSBottomSheet } from "@/components/IOSBottomSheet";
import { SegmentedControl } from "@/components/SegmentedControl";
import { formatPrice } from "@/data/products";

const detailTabs = [
  { value: "overview", label: "Overview" },
  { value: "fabric", label: "Fabric & Care" },
  { value: "fit", label: "Sizing" },
];

export function QuickViewSheet({
  product,
  open,
  onOpenChange,
  isFavorite,
  purchaseDisabled = false,
  onToggleFavorite,
  onAddToBag,
  onNavigateProduct,
}) {
  const [selectedSize, setSelectedSize] = useState(
    product?.defaultSize || "M",
  );
  const [activeTab, setActiveTab] = useState("overview");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const imgRef = useRef(null);

  useEffect(() => {
    if (product) {
      const firstAvailableSize = product.sizes?.find(
        (size) => product.stockBySize?.[size] > 0,
      );
      setSelectedSize(
        firstAvailableSize || product.defaultSize || product.sizes?.[0] || "M",
      );
      setActiveTab("overview");
      setActiveImageIdx(0);
    }
  }, [product]);

  if (!product) return null;

  const images = [product.image, product.secondaryImage].filter(Boolean);
  const sizes = product.sizes || ["XS", "S", "M", "L", "XL"];
  const selectedSizeInStock =
    product.stockBySize === undefined || product.stockBySize[selectedSize] > 0;
  const canPurchase = selectedSizeInStock && !purchaseDisabled;

  return (
    <IOSBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={`${product.category} · ${product.type}`}
      title={product.name}
      maxWidth="580px"
    >
      <div className="quick-view-sheet">
        <div className="quick-view-media">
          <div className="quick-view-image-frame">
            <img
              ref={imgRef}
              src={images[activeImageIdx] || product.image}
              alt={product.name}
              className="quick-view-img"
            />
            {product.label && (
              <span className="product-label">{product.label}</span>
            )}
          </div>
          {images.length > 1 && (
            <div className="quick-view-thumbs">
              {images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  className={`quick-view-thumb-btn${idx === activeImageIdx ? " is-active" : ""}`}
                  aria-label={`View angle ${idx + 1}`}
                  onClick={() => setActiveImageIdx(idx)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="quick-view-info">
          <div className="quick-view-price-row">
            <span className="quick-view-price">{formatPrice(product.price)}</span>
            {product.oldPrice && (
              <del className="quick-view-old-price">{formatPrice(product.oldPrice)}</del>
            )}
            <button
              type="button"
              className={`icon-button quick-view-fav${isFavorite ? " is-favorite" : ""}`}
              aria-label={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
              onClick={() => onToggleFavorite(product.id)}
            >
              <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          </div>

          <SegmentedControl
            options={detailTabs}
            value={activeTab}
            onChange={setActiveTab}
            layoutId="quick-view-tabs-pill"
            ariaLabel="Product information tabs"
            className="segmented-full"
          />

          <div className="quick-view-tab-panel">
            {activeTab === "overview" && <p>{product.description}</p>}
            {activeTab === "fabric" && <p>{product.fabricCare}</p>}
            {activeTab === "fit" && <p>{product.fitNote}</p>}
          </div>

          <div className="quick-view-sizes">
            <span className="filters-sheet-label">Select size</span>
            <div className="size-pill-grid compact">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`size-pill${selectedSize === size ? " is-selected" : ""}`}
                  disabled={product.stockBySize !== undefined && product.stockBySize[size] <= 0}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="quick-view-actions">
            <button
              type="button"
              className="button button-dark sheet-primary-cta"
              disabled={!canPurchase}
              onClick={() => {
                onAddToBag(product, selectedSize, imgRef.current);
                onOpenChange(false);
              }}
            >
              {purchaseDisabled
                ? "Preview only"
                : selectedSizeInStock
                  ? `Add to Bag · ${selectedSize}`
                  : "Sold out"}
            </button>
            <button
              type="button"
              className="text-link quick-view-full-link"
              onClick={() => {
                onOpenChange(false);
                onNavigateProduct(product.id);
              }}
            >
              Full details <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </IOSBottomSheet>
  );
}

