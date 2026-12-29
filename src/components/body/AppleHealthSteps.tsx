"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { appleHealthImportUrl } from "@/lib/body/steps-import";

export function AppleHealthSteps() {
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);

  // Links to #apple-health should land on the open instructions.
  useEffect(() => {
    if (window.location.hash === "#apple-health" && details.current) {
      details.current.open = true;
      details.current.scrollIntoView({ block: "center" });
    }
  }, []);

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
    <details ref={details} id="apple-health" className="disclosure surface px-5">
      <summary className="flex min-h-16 cursor-pointer items-center justify-between text-xl font-bold tracking-tight text-ink">
        Apple Health steps
        <svg viewBox="0 0 14 8" width="14" height="8" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted">
          <path d="m1.5 1.5 5.5 5 5.5-5" />
        </svg>
      </summary>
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
        className="mt-3 mb-5 min-h-12 w-full rounded-full bg-ink px-3 text-[15px] font-semibold text-card"
      >
        {copied ? "Copied" : "Copy import link"}
      </button>
    </details>
  );
}
