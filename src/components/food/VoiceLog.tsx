"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import { addFoodAlias } from "@/lib/food/aliases";
import { parseVoiceTranscript } from "@/lib/food/parse-voice";
import {
  resolveCandidateWithFood,
  resolveVoiceTranscript,
  type VoiceCandidate,
} from "@/lib/food/resolve-voice";
import { saveFoodLog } from "@/lib/food/save-log";
import type { FoodSummary, Meal } from "@/lib/food/types";
import { ConfidenceBadge } from "./ConfidenceBadge";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechSupported(): boolean {
  return getSpeechRecognition() != null;
}

type Props = {
  userId: string;
  date: string;
  meal: Meal;
  onDone: () => void;
  onBack: () => void;
};

export function VoiceLog({ userId, date, meal, onDone, onBack }: Props) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => speechSupported(),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [candidates, setCandidates] = useState<VoiceCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  function startListening() {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setError("Voice input isn’t available in this browser.");
      return;
    }
    setError(null);
    setCandidates(null);
    const recognition = new Ctor();
    recognition.lang = "en-GB";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        parts.push(ev.results[i]![0].transcript);
      }
      setTranscript(parts.join(" ").trim());
    };
    recognition.onerror = (ev) => {
      setListening(false);
      setError(ev.error === "not-allowed" ? "Microphone permission denied." : ev.error);
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function parseAndResolve() {
    const text = transcript.trim();
    if (!text) {
      setError("Say something first, or type the phrase.");
      return;
    }
    startTransition(async () => {
      try {
        // Ensure parser runs even if Speech API was skipped
        parseVoiceTranscript(text);
        const resolved = await resolveVoiceTranscript(text, userId);
        setCandidates(resolved);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not resolve foods");
      }
    });
  }

  function updateGrams(index: number, grams: number) {
    setCandidates((prev) => {
      if (!prev) return prev;
      return prev.map((c, i) =>
        i === index
          ? {
              ...c,
              grams,
              portionLabel: `${grams} g`,
            }
          : c,
      );
    });
  }

  function pickSuggestion(index: number, food: FoodSummary) {
    startTransition(async () => {
      setCandidates((prev) => {
        if (!prev) return prev;
        const current = prev[index];
        if (!current) return prev;
        // optimistic food swap; grams refreshed below
        const next = [...prev];
        next[index] = { ...current, food };
        return next;
      });
      const current = candidates?.[index];
      if (!current) return;
      const updated = await resolveCandidateWithFood(current, food);
      setCandidates((prev) => {
        if (!prev) return prev;
        const next = [...prev];
        next[index] = updated;
        return next;
      });
      const spoken = current.segment.foodQuery;
      if (
        spoken &&
        food.name.toLowerCase() !== spoken.toLowerCase() &&
        !food.aliases.some((a) => a.toLowerCase() === spoken.toLowerCase())
      ) {
        await addFoodAlias({ foodId: food.id, alias: spoken });
      }
    });
  }

  function confirmAll() {
    if (!candidates) return;
    const incomplete = candidates.some(
      (c) => !c.food || c.grams == null || c.grams <= 0,
    );
    if (incomplete) {
      setError("Fix each line: pick a food and set grams.");
      return;
    }
    startTransition(async () => {
      for (const c of candidates) {
        const result = await saveFoodLog({
          date,
          meal,
          foodId: c.food!.id,
          grams: c.grams!,
          portionLabel: c.portionLabel,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
      }
      onDone();
    });
  }

  if (!supported) {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-sans text-sm text-muted">
          Voice logging needs the Web Speech API (Chrome / Edge). It isn’t
          available here — use search instead.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-sans text-sm text-muted">
        Try: “200 grams of jollof and a wrap of egusi”. Confirm before saving.
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`min-h-11 rounded-sm border-[1.5px] border-ink px-4 font-sans text-sm font-semibold ${
            listening ? "bg-tomato text-card" : "bg-ink text-card"
          }`}
          aria-pressed={listening}
        >
          {listening ? "Stop" : "Mic"}
        </button>
        <button
          type="button"
          onClick={parseAndResolve}
          disabled={pending || !transcript.trim()}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold disabled:opacity-60"
        >
          Parse
        </button>
      </div>

      <label className="flex flex-col gap-1 font-sans text-sm text-muted">
        Transcript
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={3}
          className="rounded-sm border-[1.5px] border-ink bg-paper px-3 py-2 font-sans text-ink"
          placeholder="Speak or type here"
        />
      </label>

      {candidates ? (
        <ul className="flex flex-col gap-3">
          {candidates.map((c, i) => (
            <li
              key={`${c.segment.raw}-${i}`}
              className="rounded-sm border-[1.5px] border-ink bg-card p-3 shadow-[2px_2px_0_0_var(--ink)]"
            >
              <p className="font-hand text-lg text-pen">“{c.segment.raw}”</p>
              {c.food ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="font-sans text-sm font-semibold text-ink">
                    {c.food.name}
                  </span>
                  <ConfidenceBadge confidence={c.food.confidence} />
                </div>
              ) : (
                <p className="mt-2 font-sans text-sm text-tomato">
                  No match — pick a suggestion or edit the query.
                </p>
              )}

              {c.suggestions.length > 1 || !c.food ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => pickSuggestion(i, s)}
                      className={`min-h-11 rounded-sm border-[1.5px] px-2 font-sans text-xs font-semibold ${
                        c.food?.id === s.id
                          ? "border-ink bg-ink text-card"
                          : "border-ink bg-paper text-ink"
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              ) : null}

              <label className="mt-3 flex flex-col gap-1 font-sans text-sm text-muted">
                Grams
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  value={c.grams ?? ""}
                  onChange={(e) => updateGrams(i, Number(e.target.value))}
                  className="min-h-11 rounded-sm border-[1.5px] border-ink bg-paper px-3 font-sans text-ink"
                />
              </label>
              {c.portionLabel ? (
                <p className="mt-1 font-sans text-xs text-muted">
                  {c.portionLabel}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {candidates ? (
        <button
          type="button"
          onClick={confirmAll}
          disabled={pending}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : "Confirm & log"}
        </button>
      ) : null}

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <button
        type="button"
        onClick={onBack}
        className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
      >
        Back
      </button>
    </div>
  );
}
