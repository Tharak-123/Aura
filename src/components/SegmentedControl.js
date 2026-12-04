import { motion, useReducedMotion } from "framer-motion";
import { APPLE_SPRING } from "@/constants/motion";

export function SegmentedControl({
  options,
  value,
  onChange,
  layoutId = "segmented-control-pill",
  ariaLabel = "Filter options",
  className = "",
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`ios-segmented-control${className ? ` ${className}` : ""}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const optionValue = typeof option === "string" ? option : option.value;
        const optionLabel = typeof option === "string" ? option : option.label;
        const isActive = value === optionValue;

        return (
          <button
            key={optionValue}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`ios-segmented-item${isActive ? " is-active" : ""}`}
            onClick={() => onChange(optionValue)}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className="ios-segmented-pill"
                transition={
                  prefersReduced
                    ? { duration: 0.01 }
                    : APPLE_SPRING
                }
              />
            )}
            <span className="ios-segmented-label">{optionLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

