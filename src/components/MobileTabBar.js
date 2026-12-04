import { motion, useReducedMotion } from "framer-motion";
import { Home, Search, ShoppingBag, Sparkles, User } from "lucide-react";
import { APPLE_SPRING } from "@/constants/motion";

const tabs = [
  { id: "home", label: "Home", Icon: Home },
  { id: "shop", label: "Shop", Icon: Sparkles },
  { id: "search", label: "Search", Icon: Search },
  { id: "bag", label: "Bag", Icon: ShoppingBag },
  { id: "profile", label: "Profile", Icon: User },
];

export function MobileTabBar({
  activeTab,
  onSelectTab,
  cartCount,
  mobileCartIconRef,
  hidden = false,
}) {
  const prefersReduced = useReducedMotion();

  if (hidden) return null;

  return (
    <nav className="mobile-tab-bar" aria-label="Mobile navigation">
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        const isBag = id === "bag";

        return (
          <button
            key={id}
            type="button"
            className={`mobile-tab-item${isActive ? " is-active" : ""}`}
            aria-label={isBag ? `Bag, ${cartCount} items` : label}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onSelectTab(id)}
          >
            <motion.span
              ref={isBag ? mobileCartIconRef : undefined}
              className={`mobile-tab-icon${isBag ? " mobile-bag-icon" : ""}`}
              animate={
                prefersReduced
                  ? undefined
                  : {
                      scale: isActive ? 1.12 : 1,
                      y: isActive ? -1.5 : 0,
                    }
              }
              transition={APPLE_SPRING}
            >
              <Icon size={20} strokeWidth={isActive ? 2.1 : 1.7} />
              {isBag && cartCount > 0 && (
                <span className="mobile-tab-badge" aria-hidden="true">
                  {cartCount}
                </span>
              )}
            </motion.span>
            <span className="mobile-tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

