"use client";

import type { OnboardingStep } from "@/lib/onboarding/schema";
import { TOTAL_STEPS } from "@/lib/onboarding/schema";
import { SetupScribby } from "./SetupScribby";

type Props = {
  step: OnboardingStep;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backDisabled?: boolean;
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
  backLabel = "Back",
  backDisabled,
  onNext,
  nextLabel = "Continue",
  nextDisabled,
  hideNext,
}: Props) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col overflow-x-clip px-4 pb-8 pt-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">
          Step {step} of {TOTAL_STEPS}
        </p>
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"
          aria-hidden
        >
          <div
            className="meter-fill bg-ink"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <h1 className="font-sans text-4xl font-bold tracking-tight text-ink">{title}</h1>
      {subtitle ? (
        <p className="mt-2 font-sans text-sm text-muted">{subtitle}</p>
      ) : null}

      <div key={step} className="push-in relative mt-6 flex flex-1 flex-col gap-3">
        {children}
        <SetupScribby />
      </div>

      <div className="mt-8 flex gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            disabled={backDisabled}
            className="btn-quiet min-h-14 flex-1 rounded-full px-4 text-base font-semibold disabled:opacity-60"
          >
            {backLabel}
          </button>
        ) : (
          <div className="flex-1" />
        )}
        {!hideNext && onNext ? (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="min-h-14 flex-[1.4] rounded-full bg-ink px-4 text-base font-semibold text-card disabled:opacity-40"
          >
            {nextLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
