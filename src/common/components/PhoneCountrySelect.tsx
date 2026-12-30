"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementType,
} from "react";
import { createPortal } from "react-dom";
import { getCountryCallingCode, type Country } from "react-phone-number-input";
import { IconChevronDown } from "@/dashboard/components/icons";

type CountryOption = {
  value?: string;
  label: string;
  divider?: boolean;
};

type CountryIconProps = {
  country?: string;
  label?: string;
  "aria-hidden"?: boolean;
};

type PhoneCountrySelectProps = {
  name?: string;
  value?: string;
  onChange: (value?: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  options: CountryOption[];
  iconComponent: ElementType<CountryIconProps>;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  "aria-label"?: string;
};

function getCallingCode(country?: string) {
  if (!country) return "";
  try {
    return `+${getCountryCallingCode(country as Country)}`;
  } catch {
    return "";
  }
}

export default function PhoneCountrySelect({
  value,
  onChange,
  onFocus,
  onBlur,
  options,
  iconComponent: Icon,
  disabled = false,
  readOnly = false,
  "aria-label": ariaLabel = "Select country",
}: PhoneCountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const isDisabled = disabled || readOnly;

  const updateMenuPosition = useCallback(() => {
    const trigger = containerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(288, Math.max(0, viewportWidth - 32));
    const left = Math.max(16, Math.min(rect.left, viewportWidth - 16 - width));
    const spaceAbove = Math.max(0, rect.top - 8);
    const spaceBelow = Math.max(0, viewportHeight - rect.bottom - 8);
    const placeAbove = spaceAbove >= spaceBelow;
    const maxHeight = Math.min(280, placeAbove ? spaceAbove : spaceBelow);

    setMenuPosition(
      placeAbove
        ? {
            bottom: viewportHeight - rect.top + 4,
            left,
            width,
            maxHeight,
          }
        : {
            top: rect.bottom + 4,
            left,
            width,
            maxHeight,
          },
    );
  }, []);

  const selectableOptions = useMemo(
    () => options.filter((option) => !option.divider),
    [options],
  );

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return selectableOptions;

    return selectableOptions.filter((option) =>
      option.label.toLowerCase().includes(normalizedQuery),
    );
  }, [query, selectableOptions]);

  useEffect(() => {
    if (!open) return;

    updateMenuPosition();
    searchRef.current?.focus({ preventScroll: true });

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      onBlur?.();
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        onBlur?.();
      }
    }

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [open, onBlur, updateMenuPosition]);

  function handleToggle() {
    if (isDisabled) return;

    if (open) {
      setOpen(false);
      setQuery("");
      onBlur?.();
      return;
    }

    updateMenuPosition();
    setOpen(true);
    onFocus?.();
  }

  function handleSelect(country?: string) {
    onChange(country);
    setOpen(false);
    setQuery("");
    onBlur?.();
  }

  return (
    <div ref={containerRef} className="PhoneInputCountry relative shrink-0">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={isDisabled}
        onClick={handleToggle}
        className="PhoneInputCountrySelectButton flex h-full min-w-[4.5rem] cursor-pointer items-center gap-1 border-0 bg-transparent px-2.5 text-small font-medium text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 md:px-3"
      >
        <span className="tabular-nums">{getCallingCode(value) || "+91"}</span>
        <IconChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        menuPosition &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed z-[100] flex flex-col overflow-hidden rounded-[4px] border border-border bg-background shadow-md"
            style={{
              ...(menuPosition.top !== undefined
                ? { top: menuPosition.top }
                : { bottom: menuPosition.bottom }),
              left: menuPosition.left,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
            }}
          >
            <div className="shrink-0 border-b border-border p-2">
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search country..."
                className="h-9 w-full rounded-[4px] border border-border bg-background px-3 text-small text-foreground placeholder:text-muted-foreground outline-none focus:border-border focus:outline-none focus:ring-0"
              />
            </div>

            <ul
              role="listbox"
              aria-label={ariaLabel}
              className="min-h-0 max-h-56 flex-1 overflow-y-auto py-1"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-2 text-small text-muted-foreground">
                  No countries found
                </li>
              ) : (
                filteredOptions.map((option) => {
                  const selected = option.value === value;
                  const callingCode = getCallingCode(option.value);

                  return (
                    <li
                      key={option.value ?? "international"}
                      role="option"
                      aria-selected={selected}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelect(option.value)}
                        className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-small transition-colors hover:bg-surface ${
                          selected
                            ? "bg-surface-accent font-semibold text-accent"
                            : "text-foreground"
                        }`}
                      >
                        <Icon country={option.value} aria-hidden label={option.label} />
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {callingCode ? (
                          <span className="shrink-0 text-muted-foreground">
                            {callingCode}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
