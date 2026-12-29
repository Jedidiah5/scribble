"use client";

import { useState, useSyncExternalStore } from "react";

import { appleHealthImportUrl } from "@/lib/body/steps-import";

export function AppleHealthSteps() {
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState(false);

  const template = origin
    ? appleHealthImportUrl(origin)
    : "/steps/import?count=STEPS&date=DATE&source=apple-health";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(template);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="apple-health"
      className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
    >
      <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">
        Sync steps from Apple Health
      </h2>
      <p className="mt-1 font-sans text-sm text-muted">
        Scribble cannot read Health on its own. An iPhone Shortcut can send
        today&apos;s step total here.
      </p>
      <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 font-sans text-sm text-ink">
        <li>Open Shortcuts and create a new shortcut.</li>
        <li>Add Find Health Samples. Set type to Steps and date to Today.</li>
        <li>Add Calculate Statistics and choose Sum.</li>
        <li>
          Add Open URLs. Paste the link below, then replace STEPS with the Sum
          and DATE with today&apos;s date.
        </li>
        <li>
          Optional: add a Personal Automation for 21:00, or when Scribble opens,
          and run this shortcut.
        </li>
      </ol>
      <p className="mt-3 break-all rounded-2xl bg-fill px-3 py-2 font-sans text-xs text-ink">
        {template}
      </p>
      <button
        type="button"
        onClick={() => void copy()}
        className="mt-3 min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card"
      >
        {copied ? "Copied" : "Copy import link"}
      </button>
    </section>
  );
}
