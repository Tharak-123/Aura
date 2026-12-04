import { Heart, ShoppingBag, Sparkles } from "lucide-react";
import { IOSBottomSheet } from "@/components/IOSBottomSheet";
import { formatPrice, products } from "@/data/products";

export function ProfileSheet({
  open,
  onOpenChange,
  favorites,
  subscribed,
  cartCount,
  onOpenBag,
  onNavigateProduct,
  onQuickAddFavorite,
}) {
  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <IOSBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="AURA MEMBER"
      title="Your Edit & Saved"
      description="Wishlist pieces, bag summary, and studio perks."
      maxWidth="480px"
    >
      <div className="profile-sheet-content">
        <div className="profile-stats-row">
          <div className="profile-stat-card">
            <Heart size={16} aria-hidden="true" />
            <strong>{favoriteProducts.length}</strong>
            <span>Saved pieces</span>
          </div>
          <div className="profile-stat-card">
            <ShoppingBag size={16} aria-hidden="true" />
            <strong>{cartCount}</strong>
            <span>In bag</span>
          </div>
          <div className="profile-stat-card">
            <Sparkles size={16} aria-hidden="true" />
            <strong>{subscribed ? "Active" : "Guest"}</strong>
            <span>Studio notes</span>
          </div>
        </div>

        <div className="profile-wishlist-section">
          <p className="filters-sheet-label">Saved pieces</p>
          {favoriteProducts.length === 0 ? (
            <p className="profile-empty-note">
              Tap the heart icon on any piece to keep it close for later.
            </p>
          ) : (
            <div className="profile-wishlist-list">
              {favoriteProducts.map((item) => (
                <div key={item.id} className="profile-wishlist-item">
                  <img src={item.image} alt={item.name} />
                  <div className="profile-wishlist-meta">
                    <button
                      type="button"
                      className="profile-item-link"
                      onClick={() => {
                        onOpenChange(false);
                        onNavigateProduct(item.id);
                      }}
                    >
                      {item.name}
                    </button>
                    <span>{formatPrice(item.price)}</span>
                  </div>
                  <button
                    type="button"
                    className="size-pill is-selected"
                    onClick={(event) => {
                      onQuickAddFavorite(item, event);
                    }}
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="button button-dark sheet-primary-cta"
          onClick={() => {
            onOpenChange(false);
            onOpenBag();
          }}
        >
          Open Bag ({cartCount})
        </button>
      </div>
    </IOSBottomSheet>
  );
}

