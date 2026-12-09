import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { formatVnd } from '../../hooks/useFormatters';
import type { DishSummaryDto } from '../../services/types';

interface HeroDishCarouselProps {
  items: DishSummaryDto[];
  loading: boolean;
}

const FALLBACK_HERO_IMG =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=85';
const FALLBACK_PREVIEW_IMG =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80';

export const HeroDishCarousel: React.FC<HeroDishCarouselProps> = React.memo(({ items, loading }) => {
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<'down' | 'up'>('down');
  const dragStartY = useRef<number | null>(null);

  const rotateNext = () => {
    if (items.length <= 1) return;
    setSlideDirection('down');
    setCurrentSlide((prev) => (prev + 1) % items.length);
  };

  const rotatePrev = () => {
    if (items.length <= 1) return;
    setSlideDirection('up');
    setCurrentSlide((prev) => (prev - 1 + items.length) % items.length);
  };

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideDirection('down');
      setCurrentSlide((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  const handleMouseDown = (e: React.MouseEvent) => {
    dragStartY.current = e.clientY;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragStartY.current === null) return;
    const deltaY = e.clientY - dragStartY.current;
    if (deltaY > 40) {
      rotateNext();
      dragStartY.current = e.clientY;
    } else if (deltaY < -40) {
      rotatePrev();
      dragStartY.current = e.clientY;
    }
  };

  const handleMouseUp = () => {
    dragStartY.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      dragStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragStartY.current === null || e.touches.length === 0) return;
    const deltaY = e.touches[0].clientY - dragStartY.current;
    if (deltaY > 40) {
      rotateNext();
      dragStartY.current = e.touches[0].clientY;
    } else if (deltaY < -40) {
      rotatePrev();
      dragStartY.current = e.touches[0].clientY;
    }
  };

  const activeDish = items[currentSlide] || items[0] || null;
  const topIdx = items.length > 0 ? (currentSlide + 1) % items.length : 0;
  const topDish = items[topIdx];
  const btmIdx = items.length > 0 ? (currentSlide + 2) % items.length : 0;
  const btmDish = items[btmIdx];

  return (
    <div
      className="lg:col-span-6 relative w-full flex flex-col items-center justify-center select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
    >
      {loading ? (
        <div className="relative w-full max-w-[580px] flex flex-row items-center gap-4">
          <div className="flex-1 w-[62%] h-[360px] rounded-2xl bg-stone-100 animate-pulse" />
          <div className="w-[38%] h-[360px] flex flex-col justify-between gap-3.5">
            <div className="h-[48%] rounded-2xl bg-stone-100 animate-pulse" />
            <div className="h-[48%] rounded-2xl bg-stone-100 animate-pulse" />
          </div>
        </div>
      ) : items.length > 0 && activeDish ? (
        <>
          <div className="relative w-full max-w-[580px] flex flex-row items-center gap-4">
            {/* Thẻ chính: Ảnh lớn trọn vẹn */}
            <div className="flex-1 w-[62%] h-[360px] sm:h-[390px] relative">
              <AnimatePresence mode="popLayout" custom={slideDirection}>
                <motion.div
                  key={`main-${activeDish.id}`}
                  custom={slideDirection}
                  variants={{
                    enter: (dir: 'down' | 'up') => ({
                      y: dir === 'down' ? -28 : 28,
                      opacity: 0,
                    }),
                    center: {
                      y: 0,
                      opacity: 1,
                    },
                    exit: (dir: 'down' | 'up') => ({
                      y: dir === 'down' ? 28 : -28,
                      opacity: 0,
                    }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full w-full cursor-grab active:cursor-grabbing"
                >
                  <Link
                    to={`/dishes/${activeDish.id}`}
                    className="block h-full w-full rounded-2xl overflow-hidden bg-stone-100 shadow-xl border border-stone-200/80 group transition-shadow duration-300"
                  >
                    <div className="relative h-full w-full">
                      <img
                        src={activeDish.imageUrl || FALLBACK_HERO_IMG}
                        alt={activeDish.name}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-103"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent pointer-events-none" />

                      <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white space-y-1">
                        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                          {activeDish.name}
                        </h3>
                        <p className="text-sm font-medium text-stone-200">
                          {formatVnd(activeDish.price)} <span className="text-stone-300 text-xs font-normal">/ bàn 10 khách</span>
                        </p>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 2 Thẻ phụ bên phải */}
            <div className="w-[38%] h-[360px] sm:h-[390px] flex flex-col justify-between gap-3.5">
              {topDish && (
                <div
                  onClick={() => {
                    setSlideDirection('down');
                    setCurrentSlide(topIdx);
                  }}
                  className="relative h-[48%] w-full cursor-pointer rounded-2xl overflow-hidden bg-stone-100 shadow-md border border-stone-200/70 opacity-80 hover:opacity-100 transition-opacity duration-300 group"
                >
                  <img
                    src={topDish.imageUrl || FALLBACK_PREVIEW_IMG}
                    alt={topDish.name}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                    <p className="text-xs font-bold truncate group-hover:text-amber-300 transition-colors">
                      {topDish.name}
                    </p>
                    <p className="text-[11px] text-stone-300">
                      {formatVnd(topDish.price)}
                    </p>
                  </div>
                </div>
              )}

              {btmDish && (
                <div
                  onClick={() => {
                    setSlideDirection('down');
                    setCurrentSlide(btmIdx);
                  }}
                  className="relative h-[48%] w-full cursor-pointer rounded-2xl overflow-hidden bg-stone-100 shadow-md border border-stone-200/70 opacity-80 hover:opacity-100 transition-opacity duration-300 group"
                >
                  <img
                    src={btmDish.imageUrl || FALLBACK_PREVIEW_IMG}
                    alt={btmDish.name}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                    <p className="text-xs font-bold truncate group-hover:text-amber-300 transition-colors">
                      {btmDish.name}
                    </p>
                    <p className="text-[11px] text-stone-300">
                      {formatVnd(btmDish.price)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Rotary Dot Indicators */}
          {items.length > 1 && (
            <div className="flex items-center gap-2 pt-4">
              {items.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSlideDirection(idx > currentSlide ? 'down' : 'up');
                    setCurrentSlide(idx);
                  }}
                  className={`h-1.5 rounded-full transition-[width,background-color] cursor-pointer ${
                    currentSlide === idx ? 'w-6 bg-amber-800' : 'w-1.5 bg-stone-300 hover:bg-stone-400'
                  }`}
                  aria-label={`Chuyển món ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
});

HeroDishCarousel.displayName = 'HeroDishCarousel';
