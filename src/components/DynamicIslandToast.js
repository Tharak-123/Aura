import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { DYNAMIC_ISLAND_SPRING } from "@/constants/motion";
import { prefersReducedMotion } from "@/hooks/useFlyToCart";

export function DynamicIslandToast({ toast, onAction, onDismiss }) {
  const prefersReduced = Boolean(useReducedMotion()) || prefersReducedMotion();

  return (
    <div className="dynamic-island-portal" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            className="dynamic-island-toast"
            role="status"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: -28, scale: 0.88 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: -22, scale: 0.92 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : DYNAMIC_ISLAND_SPRING
            }
            onClick={onDismiss}
          >
            <span className="dynamic-island-check" aria-hidden="true">
              <Check size={12} strokeWidth={2.6} />
            </span>
            <span className="dynamic-island-text">{toast.message}</span>
            {toast.actionLabel && (
              <>
                <span className="dynamic-island-dot" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  className="dynamic-island-action"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAction?.();
                  }}
                >
                  {toast.actionLabel}
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
