import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EDITORIAL_EASE } from "@/constants/motion";
import { lookbookSlides } from "@/data/products";

export function LookbookCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef(null);
  const rafRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const goToSlide = useCallback(
    (nextIndex) => {
      const normalized =
        (nextIndex + lookbookSlides.length) % lookbookSlides.length;
      setDirection(normalized >= activeIndex ? 1 : -1);
      setActiveIndex(normalized);

      const track = trackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollTo({
          left: normalized * track.clientWidth,
          behavior: prefersReduced ? "auto" : "smooth",
        });
      }
    },
    [activeIndex, prefersReduced],
  );

  useEffect(() => {
    if (isPaused || prefersReduced) return undefined;
    const timer = setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => {
        const next = (prev + 1) % lookbookSlides.length;
        const track = trackRef.current;
        if (track && track.clientWidth > 0) {
          track.scrollTo({
            left: next * track.clientWidth,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 5500);

    return () => clearInterval(timer);
  }, [isPaused, prefersReduced]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleTrackScroll = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      const next = Math.round(track.scrollLeft / track.clientWidth);
      if (
        next !== activeIndex &&
        next >= 0 &&
        next < lookbookSlides.length
      ) {
        setDirection(next > activeIndex ? 1 : -1);
        setActiveIndex(next);
      }
    });
  };

  const currentSlide = lookbookSlides[activeIndex];
  const totalLabel = String(lookbookSlides.length).padStart(2, "0");

  return (
    <div
      className="hero-visual"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      <div
        ref={trackRef}
        className="lookbook-track"
        onScroll={handleTrackScroll}
        role="region"
        aria-roledescription="carousel"
        aria-label="Seasonal lookbook"
      >
        {lookbookSlides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.id}
              className={`lookbook-slide${isActive ? " is-active" : ""}`}
              aria-hidden={!isActive}
            >
              <img
                className="lookbook-slide-img"
                src={slide.image}
                alt={slide.alt}
                loading={index === 0 ? "eager" : "lazy"}
              />
            </div>
          );
        })}
      </div>

      <div className="hero-sticker" aria-hidden="true">
        <span>STYLE</span>
        <span>IS A</span>
        <strong>FEELING</strong>
      </div>

      <div className="hero-caption">
        <div className="lookbook-caption-left">
          <AnimatePresence mode="wait">
            <motion.span
              key={currentSlide.id}
              className="lookbook-caption-text"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.35, ease: EDITORIAL_EASE }
              }
            >
              {currentSlide.caption}
            </motion.span>
          </AnimatePresence>
          <div className="lookbook-dots" aria-label="Lookbook slides">
            {lookbookSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={`lookbook-dot${index === activeIndex ? " is-active" : ""}`}
                aria-label={`View look ${slide.id}`}
                aria-pressed={index === activeIndex}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
        </div>

        <div className="lookbook-controls">
          <div className="lookbook-nav-buttons">
            <button
              type="button"
              className="lookbook-nav-btn"
              aria-label="Previous look"
              onClick={() => goToSlide(activeIndex - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className="lookbook-nav-btn"
              aria-label="Next look"
              onClick={() => goToSlide(activeIndex + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="lookbook-counter" aria-label={`Slide ${currentSlide.id} of ${totalLabel}`}>
            <span className="odometer-slot">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={currentSlide.id}
                  className="odometer-digit"
                  initial={
                    prefersReduced
                      ? { opacity: 0 }
                      : { y: direction >= 0 ? "100%" : "-100%", opacity: 0 }
                  }
                  animate={
                    prefersReduced
                      ? { opacity: 1 }
                      : { y: "0%", opacity: 1 }
                  }
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { y: direction >= 0 ? "-100%" : "100%", opacity: 0 }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { duration: 0.42, ease: EDITORIAL_EASE }
                  }
                >
                  {currentSlide.id}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="odometer-divider">/ {totalLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
