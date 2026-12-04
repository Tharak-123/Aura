import { RotateCcw } from "lucide-react";
import { IOSBottomSheet } from "@/components/IOSBottomSheet";
import { SegmentedControl } from "@/components/SegmentedControl";
import { productTypes } from "@/data/products";

const filterCategories = ["All", "Men", "Women", "Accessories", "Sale"];
const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price ↑" },
  { value: "price-desc", label: "Price ↓" },
];

export function FiltersSheet({
  open,
  onOpenChange,
  activeFilter,
  onChangeFilter,
  activeType,
  onChangeType,
  sortBy,
  onChangeSort,
  resultCount,
  onResetFilters,
}) {
  return (
    <IOSBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="REFINE THE EDIT"
      title="Filters & Sort"
      description="Narrow pieces by collection, silhouette, or price."
      maxWidth="540px"
    >
      <div className="filters-sheet-content">
        <div className="filters-sheet-group">
          <p className="filters-sheet-label">Collection</p>
          <SegmentedControl
            options={filterCategories}
            value={activeFilter}
            onChange={(val) => {
              onChangeFilter(val);
              onChangeType("All");
            }}
            layoutId="sheet-category-pill"
            ariaLabel="Filter by collection"
            className="segmented-full"
          />
        </div>

        <div className="filters-sheet-group">
          <p className="filters-sheet-label">Sort order</p>
          <SegmentedControl
            options={sortOptions}
            value={sortBy}
            onChange={onChangeSort}
            layoutId="sheet-sort-pill"
            ariaLabel="Sort products"
            className="segmented-full"
          />
        </div>

        <div className="filters-sheet-group">
          <p className="filters-sheet-label">Piece type</p>
          <div className="filters-sheet-chips">
            <button
              type="button"
              className={`type-filter${activeType === "All" ? " is-active" : ""}`}
              onClick={() => onChangeType("All")}
            >
              All pieces
            </button>
            {productTypes.map((type) => (
              <button
                key={type}
                type="button"
                className={`type-filter${activeType === type ? " is-active" : ""}`}
                onClick={() => {
                  onChangeFilter("All");
                  onChangeType(type);
                }}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="filters-sheet-footer">
          <button
            type="button"
            className="sheet-secondary-btn"
            onClick={onResetFilters}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            className="button button-dark sheet-primary-cta"
            onClick={() => onOpenChange(false)}
          >
            Show {resultCount} {resultCount === 1 ? "piece" : "pieces"}
          </button>
        </div>
      </div>
    </IOSBottomSheet>
  );
}

