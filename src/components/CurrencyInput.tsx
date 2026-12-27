import React, { useRef } from 'react';

export function sanitizeNumericString(input: string, allowNegative = false): string {
  const trimmed = input.trim();
  const isNegative = allowNegative && trimmed.startsWith('-');
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (!digitsOnly) {
    return isNegative ? '-' : '';
  }
  // Remove leading zeros unless the value is literally "0"
  const normalized = digitsOnly.replace(/^0+(?=\d)/, '');
  return isNegative ? `-${normalized}` : normalized;
}

export function formatThousandDisplay(
  rawValue: string | number | undefined | null,
  allowNegative = false
): string {
  if (rawValue === undefined || rawValue === null) return '';
  const str = typeof rawValue === 'number'
    ? (Number.isNaN(rawValue) ? '' : String(Math.trunc(rawValue)))
    : String(rawValue);

  if (!str) return '';
  if (allowNegative && str === '-') return '-';

  const clean = sanitizeNumericString(str, allowNegative);
  if (!clean || clean === '-') return clean;

  const isNegative = clean.startsWith('-');
  const digits = isNegative ? clean.slice(1) : clean;
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNegative ? `-${formatted}` : formatted;
}

interface CurrencyInputProps {
  value: string | number;
  onValueChange: (rawValue: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  allowNegative?: boolean;
  prefix?: string;
  className?: string;
  prefixClassName?: string;
  containerClassName?: string;
  autoFocus?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onValueChange,
  placeholder = '0',
  required = false,
  disabled = false,
  allowNegative = false,
  prefix,
  className = '',
  prefixClassName = '',
  containerClassName = '',
  autoFocus = false,
  id,
  name,
  ariaLabel,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const displayValue = formatThousandDisplay(value, allowNegative);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const rawTyped = el.value;
    const selectionStart = el.selectionStart ?? rawTyped.length;

    // Count meaningful characters (digits, and leading minus if allowed) before caret
    const beforeCaret = rawTyped.slice(0, selectionStart);
    const hasLeadingMinusBefore = allowNegative && beforeCaret.trimStart().startsWith('-');
    const digitsBeforeCaret = beforeCaret.replace(/\D/g, '').length;

    const cleanRaw = sanitizeNumericString(rawTyped, allowNegative);
    const nextFormatted = formatThousandDisplay(cleanRaw, allowNegative);

    onValueChange(cleanRaw);

    // Restore cursor position cleanly after React updates the formatted value
    requestAnimationFrame(() => {
      const node = inputRef.current;
      if (!node) return;
      let targetPos = 0;
      let seenDigits = 0;

      if (hasLeadingMinusBefore && nextFormatted.startsWith('-')) {
        targetPos = 1;
      }

      if (digitsBeforeCaret > 0) {
        for (let i = 0; i < nextFormatted.length; i++) {
          if (/\d/.test(nextFormatted[i])) {
            seenDigits++;
            if (seenDigits === digitsBeforeCaret) {
              targetPos = i + 1;
              break;
            }
          }
        }
        if (seenDigits < digitsBeforeCaret) {
          targetPos = nextFormatted.length;
        }
      }

      try {
        node.setSelectionRange(targetPos, targetPos);
      } catch {
        // Ignore if input is unfocused
      }
    });
  };

  if (prefix) {
    return (
      <div className={`relative ${containerClassName}`}>
        <span
          className={`pointer-events-none select-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-gray-400 dark:text-slate-400 ${prefixClassName}`}
        >
          {prefix}
        </span>
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          inputMode={allowNegative ? 'text' : 'numeric'}
          autoComplete="off"
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          placeholder={placeholder}
          value={displayValue}
          onChange={handleChange}
          className={className}
        />
      </div>
    );
  }

  return (
    <input
      ref={inputRef}
      id={id}
      name={name}
      type="text"
      inputMode={allowNegative ? 'text' : 'numeric'}
      autoComplete="off"
      required={required}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      className={className}
    />
  );
};
