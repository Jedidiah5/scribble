"use client";

import { useState } from "react";

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="flex flex-col gap-2 font-sans text-sm text-ink" htmlFor={id}>
      {label}
      <span className="flex gap-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          name={id}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-tomato"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="min-h-11 shrink-0 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}
