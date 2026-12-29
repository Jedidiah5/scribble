"use client";

import type { OnboardingStep } from "@/lib/onboarding/schema";
import { TOTAL_STEPS } from "@/lib/onboarding/schema";

type Props = {
  step: OnboardingStep;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  hideNext?: boolean;
};

export function StepChrome({
  step,
  title,
  subtitle,
  children,
  onBack,
  onNext,
  nextLabel = "Continue",
  nextDisabled,
  hideNext,
}: Props) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-8 pt-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
          Step {step} of {TOTAL_STEPS}
        </p>
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"
          aria-hidden
        >
          <div
            className="h-full bg-ink transition-[width] duration-500 ease-out"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <h1 className="font-sans text-4xl font-semibold tracking-tight text-ink">{title}</h1>
      {subtitle ? (
        <p className="mt-2 font-sans text-sm text-muted">{subtitle}</p>
      ) : null}

      <div className="glass mt-6 flex flex-1 flex-col gap-3 rounded-2xl p-4">
        {children}
      </div>

      <div className="mt-8 flex gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="glass-pill min-h-11 flex-1 rounded-full px-4 font-sans text-sm font-semibold"
          >
            Back
          </button>
        ) : (
          <div className="flex-1" />
        )}
        {!hideNext && onNext ? (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="min-h-11 flex-[1.4] rounded-full bg-ink px-4 font-sans text-sm font-semibold text-card disabled:opacity-40"
          >
            {nextLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
