import { useEffect, useRef, useState } from "react";
import { Check, Ruler } from "lucide-react";
import { IOSBottomSheet } from "@/components/IOSBottomSheet";
import { formatPrice } from "@/data/products";

const sizeDimensions = {
  XS: "Chest 36\" · Length 26\"",
  S: "Chest 38\" · Length 27\"",
  M: "Chest 40\" · Length 28\"",
  L: "Chest 42\" · Length 29\"",
  XL: "Chest 44\" · Length 30\"",
  "One Size": "Universal adjustable studio fit",
};

export function SizeSelectionSheet({
  product,
  open,
  purchaseDisabled = false,
  onOpenChange,
  onConfirmSize,
}) {
  const [selectedSize, setSelectedSize] = useState(
    product?.defaultSize || "M",
  );
  const previewImgRef = useRef(null);

  useEffect(() => {
    if (product) {
      const firstAvailableSize = product.sizes?.find(
        (size) => product.stockBySize?.[size] > 0,
      );
      setSelectedSize(
        firstAvailableSize || product.defaultSize || product.sizes?.[0] || "M",
      );
    }
  }, [product]);

  if (!product) return null;

  const sizes = product.sizes || ["XS", "S", "M", "L", "XL"];
  const selectedSizeInStock =
    product.stockBySize === undefined || product.stockBySize[selectedSize] > 0;
  const canPurchase = selectedSizeInStock && !purchaseDisabled;

  return (
    <IOSBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="SELECT SIZE"
      title={product.name}
      description={product.fitNote}
      maxWidth="460px"
    >
      <div className="size-sheet-content">
        <div className="size-sheet-product">
          <img
            ref={previewImgRef}
            src={product.image}
            alt={product.name}
            className="size-sheet-thumb"
          />
          <div>
            <p className="product-category">{product.category} · {product.type}</p>
            <div className="size-sheet-price-row">
              <strong>{formatPrice(product.price)}</strong>
              {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
            </div>
            <p className="size-sheet-fit-note">
              <Ruler size={13} aria-hidden="true" />
              <span>{product.fitNote}</span>
            </p>
          </div>
        </div>

        <div className="size-pill-grid" role="radiogroup" aria-label="Available sizes">
          {sizes.map((size) => {
            const isSelected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`size-pill${isSelected ? " is-selected" : ""}`}
                disabled={product.stockBySize !== undefined && product.stockBySize[size] <= 0}
                onClick={() => setSelectedSize(size)}
              >
                <span>{size}</span>
                {isSelected && <Check size={13} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="size-guide-caption">
          <span>Selected measurement:</span>
          <strong>{sizeDimensions[selectedSize] || "Standard editorial fit"}</strong>
        </div>

        <button
          type="button"
          className="button button-dark sheet-primary-cta"
          disabled={!canPurchase}
          onClick={() => {
            onConfirmSize(product, selectedSize, previewImgRef.current);
            onOpenChange(false);
          }}
        >
          {purchaseDisabled
            ? "Preview only"
            : selectedSizeInStock
              ? `Add Size ${selectedSize} to Bag · ${formatPrice(product.price)}`
              : "Sold out"}
        </button>
      </div>
    </IOSBottomSheet>
  );
}

