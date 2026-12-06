import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, Heart } from "lucide-react";
import { EDITORIAL_EASE, PRODUCT_GRID_STAGGER } from "@/constants/motion";
import { formatPrice } from "@/data/products";

export function ProductCard({
  product,
  index,
  isFavorite,
  purchaseDisabled = false,
  onToggleFavorite,
  onQuickAdd,
  onOpenQuickView,
  onOpenSizeSheet,
  onNavigateProduct,
}) {
  const prefersReduced = useReducedMotion();
  const hasStock =
    product.totalStock === undefined || product.totalStock > 0;
  const cardRef = useRef(null);
  const [isVisible, setIsVisible] = useState(
    () => typeof IntersectionObserver === "undefined" || Boolean(prefersReduced),
  );

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    const node = cardRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReduced]);

  return (
    <motion.article
      ref={cardRef}
      className="product-card"
      initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      animate={
        prefersReduced || isVisible
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 24 }
      }
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              duration: 0.56,
              delay: (index % 4) * PRODUCT_GRID_STAGGER,
              ease: EDITORIAL_EASE,
            }
      }
    >
      <div className="product-image-wrap">
        <img
          className="product-image"
          src={product.image}
          alt={product.name}
          loading="lazy"
        />
        {product.secondaryImage && (
          <img
            className="product-image-secondary"
            src={product.secondaryImage}
            alt=""
            aria-hidden="true"
            loading="lazy"
          />
        )}

        <button
          type="button"
          className="product-image-hitarea"
          aria-label={`View details for ${product.name}`}
          onClick={() => onNavigateProduct(product.id)}
        />

        {product.label && (
          <span className="product-label">{product.label}</span>
        )}

        <div className="product-card-top-actions">
          <button
            className="quick-view-pill"
            type="button"
            aria-label={`Quick view ${product.name}`}
            onClick={() => onOpenQuickView(product)}
          >
            <Eye size={14} aria-hidden="true" />
          </button>

          <button
            className={`favorite-button${isFavorite ? " is-favorite" : ""}`}
            type="button"
            aria-label={
              isFavorite
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            onClick={() => onToggleFavorite(product.id)}
          >
            <Heart
              size={17}
              fill={isFavorite ? "currentColor" : "none"}
            />
          </button>
        </div>

        <div className="product-card-bottom-actions">
          <button
            className="quick-add"
            type="button"
            onClick={(event) => onQuickAdd(product, event)}
            disabled={!hasStock || purchaseDisabled}
          >
            {purchaseDisabled
              ? "Preview only"
              : hasStock
                ? <>Add to bag <span>+</span></>
                : "Sold out"}
          </button>
          <button
            className="size-select-trigger"
            type="button"
            aria-label={`Select size for ${product.name}`}
            onClick={() => onOpenSizeSheet(product)}
            disabled={!hasStock}
          >
            Sizes
          </button>
        </div>
      </div>

      <div className="product-details">
        <button
          type="button"
          className="product-title-link"
          onClick={() => onNavigateProduct(product.id)}
        >
          <p className="product-category">{product.category}</p>
          <h3>{product.name}</h3>
        </button>
        <div className="product-prices">
          <span>{formatPrice(product.price)}</span>
          {product.oldPrice && (
            <del>{formatPrice(product.oldPrice)}</del>
          )}
        </div>
      </div>
    </motion.article>
  );
}
