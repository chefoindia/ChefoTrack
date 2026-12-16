"use client";

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

/* A row of single-digit boxes for e-mail codes.
   - typing a digit moves to the next box, Backspace on an empty box goes back;
   - pasting (or an SMS/e-mail autofill of) the whole code fills every box;
   - numeric keyboard on phones (inputMode="numeric"), one-time-code autofill hint on the first box.
   `onComplete` fires once all boxes hold a digit. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 4,
  disabled,
  invalid,
  autoFocus,
  id,
  label = "Verification code",
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  id?: string;
  label?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const focus = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const setAt = (i: number, raw: string) => {
    let only = raw.replace(/\D/g, "");
    if (!only) return;
    // A digit typed next to the existing one (caret not on it): keep just the new digit.
    if (only.length === 2 && digits[i] && only.includes(digits[i])) only = only.startsWith(digits[i]) ? only[1] : only[0];
    if (only.length > 1) {
      // Autofill or a fast paste into one box: spread from this box on.
      const merged = (value.slice(0, i) + only).slice(0, length);
      commit(merged);
      focus(merged.length >= length ? length - 1 : merged.length);
      return;
    }
    // Keep the code contiguous: a digit typed past a gap lands in the first empty box.
    const at = Math.min(i, value.length);
    const next = value.slice(0, at) + only + value.slice(at + 1);
    commit(next);
    if (at < length - 1) focus(at + 1);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[i]) {
        onChange(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        onChange(value.slice(0, i - 1) + value.slice(i));
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    } else if (e.key.length === 1 && !/\d/.test(e.key) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    const code = text.slice(0, length);
    commit(code);
    focus(code.length >= length ? length - 1 : code.length);
  };

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2.5 sm:gap-3">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? id : undefined}
          value={d}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={i === 0 ? length : 1}
          disabled={disabled}
          aria-label={`Digit ${i + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          className={cn(
            "size-14 rounded-xl border border-line bg-white text-center text-2xl font-semibold tabular-nums text-ink shadow-xs transition-colors sm:size-16",
            "focus:border-brand-400 focus:outline-none focus:ring-3 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted",
            d && "border-brand-300 bg-brand-50/40",
            invalid && "border-danger-500 bg-danger-50/40 focus:ring-danger-100",
          )}
        />
      ))}
    </div>
  );
}

/** Small muted "Development code: 1234" note — only when the API sent one (mail off, non-production). */
export function DevCodeNote({ code }: { code?: string | null }) {
  if (!code) return null;
  return (
    <p className="mt-3 text-center text-xs text-muted">
      Development code: <span className="font-mono font-semibold tracking-widest text-ink">{code}</span>
    </p>
  );
}

/** Human message for an OTP verify/send error. */
export function otpErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === "OTP_INVALID") {
      const left = (e.details as { attemptsLeft?: number } | undefined)?.attemptsLeft;
      if (typeof left === "number") {
        return left > 0 ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "That code is not right, and no tries are left. Send a new code.";
      }
      return "That code is not right. Check the e-mail and try again.";
    }
    if (e.code === "OTP_EXPIRED") return "This code has expired or was used too many times. Send a new code.";
  }
  return errorMessage(e);
}


/** True when the code can no longer be used (expired, used, or no tries left) — a new one must be sent. */
export function otpIsDead(e: unknown): boolean {
  return (
    e instanceof ApiError &&
    (e.code === "OTP_EXPIRED" || (e.code === "OTP_INVALID" && (e.details as { attemptsLeft?: number } | undefined)?.attemptsLeft === 0))
  );
}
