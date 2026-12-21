"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Variants } from "motion/react";
import { ChevronDown, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./multi-select.module.css";

export interface MultiSelectOption {
  value: string;
  label: string;
  meta?: string;
  keywords?: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  searchable?: boolean;
  description?: string;
  maxVisible?: number;
  disabled?: boolean;
  className?: string;
}

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

const enter = motionTokens.ease.enter;
const standard = motionTokens.ease.standard;

const slot: Variants = {
  hidden: { width: 0, opacity: 0 },
  shown: { width: "auto", opacity: 1, transition: { width: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast, ease: enter } } },
  gone: { width: 0, opacity: 0, transition: { width: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.instant, ease: standard } } },
};

const chip: Variants = {
  hidden: { scale: 0.9, filter: `blur(${motionTokens.blur.soft}px)` },
  shown: { scale: 1, filter: "blur(0px)", transition: { ...motionTokens.spring.snappy, filter: { duration: motionTokens.duration.standard, ease: enter } } },
  gone: { scale: 0.9, filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.instant, ease: standard } },
};

const fade: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: motionTokens.duration.instant } },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
};
const slotFade: Variants = {
  hidden: { opacity: 0 },
  shown: { width: "auto", opacity: 1, transition: { duration: motionTokens.duration.instant } },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
};
const chipStill: Variants = {
  hidden: { scale: 1, filter: "blur(0px)" },
  shown: { scale: 1, filter: "blur(0px)" },
  gone: { scale: 1, filter: "blur(0px)" },
};

const roll: Variants = {
  hidden: (direction: number) => ({ opacity: 0, y: `${direction * 0.5}em`, filter: `blur(${motionTokens.blur.subtle}px)` }),
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: motionTokens.duration.standard, ease: enter } },
  gone: (direction: number) => ({ opacity: 0, y: `${direction * -0.5}em`, filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.instant, ease: standard } }),
};

function CheckMark({ reduce }: { reduce: boolean | null }) {
  return (
    <svg className={styles.check} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <motion.path
        d="M4 12.5 9 17.5 20 6.5"
        initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        transition={reduce ? { duration: motionTokens.duration.instant } : { pathLength: { duration: motionTokens.duration.standard, ease: enter }, opacity: { duration: motionTokens.duration.instant } }}
      />
    </svg>
  );
}

export function MultiSelect({
  label,
  options,
  value,
  defaultValue = [],
  onValueChange,
  placeholder = "Chọn mục",
  searchPlaceholder,
  emptyText = "Không tìm thấy nguyên liệu phù hợp",
  searchable = false,
  description,
  maxVisible = 2,
  disabled = false,
  className,
}: MultiSelectProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const listboxId = `${id}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [internal, setInternal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const selected = value ?? internal;
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const labelFor = useCallback(
    (item: string) => options.find((option) => option.value === item)?.label ?? item,
    [options]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = normalizeText(query);
    return options.filter((opt) => {
      const target = normalizeText(`${opt.label} ${opt.meta ?? ""} ${opt.keywords ?? ""}`);
      return target.includes(q);
    });
  }, [options, query, searchable]);

  const visible = selected.slice(0, maxVisible).map((item) => ({ value: item, label: labelFor(item) }));
  const remaining = Math.max(0, selected.length - visible.length);

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setActiveIndex(-1);
      setQuery("");
    }
  }

  const [previousRemaining, setPreviousRemaining] = useState(remaining);
  const [countDirection, setCountDirection] = useState(1);
  if (previousRemaining !== remaining) {
    setPreviousRemaining(remaining);
    setCountDirection(remaining > previousRemaining ? 1 : -1);
  }

  const syncMenuPosition = useCallback(() => {
    const el = controlRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const maxHeight = Math.max(160, Math.min(260, spaceBelow));
    setMenuStyle({
      position: "fixed",
      top: `${rect.bottom + 6}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      maxHeight: `${maxHeight}px`,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    syncMenuPosition();
    window.addEventListener("resize", syncMenuPosition);
    window.addEventListener("scroll", syncMenuPosition, true);
    return () => {
      window.removeEventListener("resize", syncMenuPosition);
      window.removeEventListener("scroll", syncMenuPosition, true);
    };
  }, [open, selected.length, syncMenuPosition]);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const update = (next: string[]) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const toggle = (option: MultiSelectOption) => {
    if (disabled || option.disabled) return;
    update(
      selectedSet.has(option.value)
        ? selected.filter((item) => item !== option.value)
        : [...selected, option.value]
    );
    if (searchable) {
      inputRef.current?.focus();
    }
  };

  const removeChip = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    update(selected.filter((item) => item !== val));
  };

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation();
    update([]);
    setQuery("");
    if (searchable) {
      inputRef.current?.focus();
    } else {
      setOpen(false);
    }
  };

  const enabled = filteredOptions
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (open && activeIndex >= 0 && filteredOptions[activeIndex]) {
        toggle(filteredOptions[activeIndex]!);
      } else {
        setOpen((current) => !current);
      }
      return;
    }
    if (!searchable && event.key === " ") {
      event.preventDefault();
      setOpen((current) => !current);
      return;
    }
    if (searchable && event.key === "Backspace" && !query && selected.length > 0) {
      update(selected.slice(0, -1));
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        event.stopPropagation();
        setOpen(false);
      }
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && enabled.length) {
      event.preventDefault();
      setOpen(true);
      const current = enabled.indexOf(activeIndex);
      const next =
        current < 0
          ? event.key === "ArrowDown"
            ? 0
            : enabled.length - 1
          : event.key === "ArrowDown"
            ? (current + 1) % enabled.length
            : (current - 1 + enabled.length) % enabled.length;
      setActiveIndex(enabled[next]!);
    }
  };

  const reduce = useReducedMotion();

  const menuNode = (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          ref={menuRef}
          id={listboxId}
          className={styles.menu}
          style={menuStyle}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: reduce
              ? { duration: motionTokens.duration.instant }
              : { ...motionTokens.spring.snappy, opacity: { duration: motionTokens.duration.fast, ease: enter } },
          }}
          exit={{
            opacity: 0,
            ...(reduce ? {} : { y: -4, scale: 0.98 }),
            transition: { duration: motionTokens.duration.instant, ease: standard },
          }}
        >
          {filteredOptions.length === 0 ? (
            <div className={styles.empty}>{emptyText}</div>
          ) : (
            filteredOptions.map((option, index) => {
              const isSelected = selectedSet.has(option.value);
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  key={option.value}
                  className={`${styles.option} ${isSelected ? styles.optionSelected : ""}`}
                  data-active={activeIndex === index}
                  disabled={option.disabled}
                  onPointerMove={() => {
                    if (activeIndex !== index) setActiveIndex(index);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(option)}
                >
                  <span className={styles.optionMain}>{option.label}</span>
                  <span className={styles.optionRight}>
                    {option.meta && <span className={styles.optionMeta}>{option.meta}</span>}
                    <span className={styles.checkWrap}>
                      <AnimatePresence initial={false}>
                        {isSelected && <CheckMark key="check" reduce={reduce} />}
                      </AnimatePresence>
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={rootRef} className={[styles.field, className].filter(Boolean).join(" ")}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div ref={controlRef} className={styles.control}>
        {searchable ? (
          <div
            className={`${styles.trigger} ${styles.searchTrigger} ${selected.length ? styles.hasClear : ""}`}
            data-expanded={open}
            onClick={() => {
              if (!disabled) {
                setOpen(true);
                inputRef.current?.focus();
              }
            }}
          >
            <Search className={styles.searchIcon} size={15} aria-hidden="true" />
            <div className={styles.searchValueWrap}>
              <AnimatePresence initial={false}>
                {visible.map((item) => (
                  <motion.span
                    key={`chip-${item.value}`}
                    className={styles.slot}
                    variants={reduce ? slotFade : slot}
                    initial="hidden"
                    animate="shown"
                    exit="gone"
                  >
                    <motion.span className={styles.chip} variants={reduce ? chipStill : chip}>
                      <span className={styles.chipText}>{item.label}</span>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={`Bỏ chọn ${item.label}`}
                        className={styles.chipRemove}
                        onClick={(e) => removeChip(item.value, e)}
                      >
                        <X size={11} aria-hidden="true" />
                      </button>
                    </motion.span>
                  </motion.span>
                ))}
                {remaining > 0 && (
                  <motion.span
                    key="more"
                    className={styles.slot}
                    variants={reduce ? slotFade : slot}
                    initial="hidden"
                    animate="shown"
                    exit="gone"
                  >
                    <motion.span className={styles.more} variants={reduce ? chipStill : chip}>
                      +
                      <span className={styles.count}>
                        <AnimatePresence initial={false} custom={countDirection}>
                          <motion.span
                            key={remaining}
                            custom={countDirection}
                            variants={reduce ? fade : roll}
                            initial="hidden"
                            animate="shown"
                            exit="gone"
                          >
                            {remaining}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </motion.span>
                  </motion.span>
                )}
              </AnimatePresence>
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                disabled={disabled}
                value={query}
                aria-labelledby={labelId}
                aria-expanded={open}
                aria-controls={listboxId}
                aria-autocomplete="list"
                placeholder={selected.length ? "Tìm thêm..." : searchPlaceholder ?? placeholder}
                className={styles.searchInput}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
              />
            </div>
            <ChevronDown
              className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
              size={16}
              aria-hidden="true"
              onClick={(e) => {
                e.stopPropagation();
                if (!disabled) setOpen((c) => !c);
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            className={`${styles.trigger} ${selected.length ? styles.hasClear : ""}`}
            disabled={disabled}
            aria-labelledby={`${labelId} ${valueId}`}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listboxId}
            onClick={() => setOpen((current) => !current)}
            onKeyDown={handleKeyDown}
          >
            <span id={valueId} className={styles.srOnly}>
              {selected.length ? selected.map(labelFor).join(", ") : placeholder}
            </span>
            <span className={styles.value} aria-hidden="true">
              <AnimatePresence initial={false}>
                {visible.map((item) => (
                  <motion.span
                    key={`chip-${item.value}`}
                    className={styles.slot}
                    variants={reduce ? slotFade : slot}
                    initial="hidden"
                    animate="shown"
                    exit="gone"
                  >
                    <motion.span className={styles.chip} variants={reduce ? chipStill : chip}>
                      {item.label}
                    </motion.span>
                  </motion.span>
                ))}
                {remaining > 0 && (
                  <motion.span
                    key="more"
                    className={styles.slot}
                    variants={reduce ? slotFade : slot}
                    initial="hidden"
                    animate="shown"
                    exit="gone"
                  >
                    <motion.span className={styles.more} variants={reduce ? chipStill : chip}>
                      +
                      <span className={styles.count}>
                        <AnimatePresence initial={false} custom={countDirection}>
                          <motion.span
                            key={remaining}
                            custom={countDirection}
                            variants={reduce ? fade : roll}
                            initial="hidden"
                            animate="shown"
                            exit="gone"
                          >
                            {remaining}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </motion.span>
                  </motion.span>
                )}
                {!selected.length && (
                  <motion.span key="placeholder" className={styles.placeholder} variants={fade} initial="hidden" animate="shown" exit="gone">
                    {placeholder}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
          </button>
        )}

        <AnimatePresence initial={false}>
          {selected.length > 0 && !disabled && (
            <motion.button
              type="button"
              aria-label="Xóa tất cả lựa chọn"
              className={styles.clear}
              onClick={clear}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, filter: `blur(${motionTokens.blur.subtle}px)` }}
              animate={{
                opacity: 1,
                scale: 1,
                filter: "blur(0px)",
                transition: reduce
                  ? { duration: motionTokens.duration.instant }
                  : { ...motionTokens.spring.snappy, opacity: { duration: motionTokens.duration.fast } },
              }}
              exit={{
                opacity: 0,
                ...(reduce ? {} : { scale: 0.7, filter: `blur(${motionTokens.blur.subtle}px)` }),
                transition: { duration: motionTokens.duration.instant, ease: standard },
              }}
              whileTap={{ scale: reduce ? 1 : 0.96, transition: { duration: motionTokens.duration.instant, ease: standard } }}
            >
              <X size={14} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>

        {typeof document !== "undefined" ? createPortal(menuNode, document.body) : menuNode}
      </div>
      {description && <span className={styles.description}>{description}</span>}
    </div>
  );
}
