import { RefObject, useEffect, useRef } from "react";

export const useMousePositionRef = (
  containerRef?: RefObject<HTMLElement | SVGElement | null>
) => {
  const positionRef = useRef({ x: 0, y: 0 });
  const rectRef = useRef<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const measureRect = () => {
      if (containerRef && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        rectRef.current = {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        };
      } else {
        rectRef.current = null;
      }
    };

    measureRect();

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measureRect();
      });
    };

    let resizeObserver: ResizeObserver | null = null;
    if (
      typeof ResizeObserver !== "undefined" &&
      containerRef &&
      containerRef.current
    ) {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(containerRef.current);
    }

    const updatePosition = (x: number, y: number) => {
      if (containerRef && containerRef.current) {
        if (!rectRef.current) {
          measureRect();
        }
        const rect = rectRef.current;
        if (rect) {
          // Calculate relative position centered at container center (0, 0 at rest)
          const relativeX = x - (rect.left + rect.width / 2);
          const relativeY = y - (rect.top + rect.height / 2);
          positionRef.current = { x: relativeX, y: relativeY };
          return;
        }
      }
      const relativeX = x - window.innerWidth / 2;
      const relativeY = y - window.innerHeight / 2;
      positionRef.current = { x: relativeX, y: relativeY };
    };

    const handleMouseMove = (ev: MouseEvent) => {
      updatePosition(ev.clientX, ev.clientY);
    };

    const handleTouchMove = (ev: TouchEvent) => {
      if (ev.touches.length > 0) {
        const touch = ev.touches[0];
        updatePosition(touch.clientX, touch.clientY);
      }
    };

    // Listen for passive mouse/touch events and throttled resize/scroll rect updates
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("scroll", scheduleMeasure, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", scheduleMeasure);
    };
  }, [containerRef]);

  return positionRef;
};
