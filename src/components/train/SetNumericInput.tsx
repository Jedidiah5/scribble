"use client";

import { useState } from "react";

import {
  parseNumericDraft,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from "@/lib/train/set-numeric";

type Props = {
  stored: number | null;
  display: string;
  allowDecimal: boolean;
  disabled?: boolean;
  placeholder?: string;
  "aria-label": string;
  onCommit: (value: number | null) => void;
};

/**
 * Controlled numeric field that keeps the in-progress string locally so
 * parent re-renders (Dexie saves, timers) cannot remount or reset the caret.
 */
export function SetNumericInput({
  stored,
  display,
  allowDecimal,
  disabled,
  placeholder,
  "aria-label": ariaLabel,
  onCommit,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (stored == null ? "" : display);

  return (
    <input
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="done"
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={shown}
      onFocus={() => {
        setDraft(stored == null ? "" : display);
      }}
      onChange={(event) => {
        const next = allowDecimal
          ? sanitizeDecimalInput(event.target.value)
          : sanitizeIntegerInput(event.target.value);
        setDraft(next);
        onCommit(parseNumericDraft(next));
      }}
      onBlur={() => {
        if (draft != null) onCommit(parseNumericDraft(draft));
        setDraft(null);
      }}
      className="field min-h-11 w-full rounded-xl px-1 text-center tabular-nums"
    />
  );
}
