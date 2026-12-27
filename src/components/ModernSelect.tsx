import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, Search, X } from 'lucide-react';

export interface ModernSelectOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  colorDot?: string;
  searchText?: string;
  disabled?: boolean;
}

interface ModernSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ModernSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
}

export const ModernSelect: React.FC<ModernSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  searchable = false,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options found',
  disabled = false,
  className = '',
  triggerClassName = '',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.subtitle || ''} ${opt.badge || ''} ${opt.searchText || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, searchable, searchQuery]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Reset search & focus input when opened
  useEffect(() => {
    if (open) {
      setSearchQuery('');
      const currentIndex = options.findIndex((o) => o.value === value);
      setHighlightedIdx(currentIndex >= 0 ? currentIndex : 0);

      if (searchable) {
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
      }
    }
  }, [open, searchable, options, value]);

  // Keep highlight index within bounds when filtering
  useEffect(() => {
    if (highlightedIdx >= filteredOptions.length) {
      setHighlightedIdx(0);
    }
  }, [filteredOptions.length, highlightedIdx]);

  const handleToggle = () => {
    if (disabled) return;
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 240 && spaceAbove > spaceBelow);
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = (opt: ModernSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyNavigation = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleToggle();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightedIdx];
      if (target) {
        handleSelect(target);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyNavigation}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full px-3.5 py-2.5 rounded-2xl bg-[#F8F9FD] dark:bg-slate-800/90 border text-xs font-semibold text-left flex items-center justify-between gap-2 transition-all outline-hidden cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'border-black dark:border-[#24D0FE] bg-white dark:bg-slate-800 ring-2 ring-black/5 dark:ring-[#24D0FE]/20'
            : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 text-gray-800 dark:text-slate-100'
        } ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedOption?.colorDot && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20"
              style={{ backgroundColor: selectedOption.colorDot }}
            />
          )}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-gray-900 dark:text-slate-100'
                : 'text-gray-400 dark:text-slate-400 font-medium'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-gray-400 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-black dark:text-[#24D0FE]' : ''
          }`}
        />
      </button>

      {/* Dropdown Popover */}
      {open && (
        <div
          role="listbox"
          className={`absolute z-[70] w-full min-w-[210px] ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-black/[0.08] dark:border-slate-700/80 overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
        >
          {/* Optional Search Input */}
          {searchable && (
            <div className="p-2 border-b border-gray-100 dark:border-slate-800 bg-[#F8F9FD]/80 dark:bg-slate-900/90">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyNavigation}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-hidden focus:border-black dark:focus:border-[#24D0FE]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Option List */}
          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-5 px-3 text-center text-xs text-gray-400 dark:text-slate-500">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-black text-white dark:bg-[#24D0FE]/15 dark:text-[#24D0FE]'
                        : isHighlighted
                        ? 'bg-[#F1F3F9] dark:bg-slate-800 text-gray-900 dark:text-slate-100'
                        : 'text-gray-800 dark:text-slate-200 hover:bg-[#F1F3F9] dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {opt.colorDot && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15 dark:ring-white/20"
                          style={{ backgroundColor: opt.colorDot }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">
                            {opt.label}
                          </span>
                          {opt.badge && (
                            <span
                              className={`text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0 ${
                                isSelected
                                  ? 'bg-white/15 text-white dark:bg-[#24D0FE]/20 dark:text-[#24D0FE]'
                                  : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-300'
                              }`}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        {opt.subtitle && (
                          <span
                            className={`text-[10.5px] block truncate mt-0.5 ${
                              isSelected
                                ? 'text-gray-300 dark:text-sky-200/80'
                                : 'text-gray-400 dark:text-slate-400'
                            }`}
                          >
                            {opt.subtitle}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#24D0FE]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
