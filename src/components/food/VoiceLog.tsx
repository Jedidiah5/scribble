"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import { addFoodAlias } from "@/lib/food/aliases";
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
  const [gramDrafts, setGramDrafts] = useState<Record<number, string>>({});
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
    let heard = "";
    recognition.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        parts.push(ev.results[i]![0].transcript);
      }
      heard = parts.join(" ").trim();
      setTranscript(heard);
    };
    recognition.onerror = (ev) => {
      setListening(false);
      setError(ev.error === "not-allowed" ? "Microphone permission denied." : ev.error);
    };
    recognition.onend = () => {
      setListening(false);
      // No second tap: look the foods up as soon as they stop talking.
      if (heard) findFoods(heard);
    };
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function findFoods(said: string) {
    const text = said.trim();
    if (!text) {
      setError("Say something first, or type the phrase.");
      return;
    }
    startTransition(async () => {
      try {
        const resolved = await resolveVoiceTranscript(text, userId);
        setCandidates(resolved);
        setGramDrafts({});
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not resolve foods");
      }
    });
  }

  function removeLine(index: number) {
    setError(null);
    setGramDrafts({});
    setCandidates((prev) => {
      const next = prev?.filter((_, i) => i !== index) ?? [];
      return next.length > 0 ? next : null;
    });
  }

  function updateGrams(index: number, raw: string) {
    const grams =
      raw === "" || raw === "."
        ? null
        : Number.isFinite(Number(raw))
          ? Number(raw)
          : null;
    setCandidates((prev) => {
      if (!prev) return prev;
      return prev.map((c, i) =>
        i === index
          ? {
              ...c,
              grams,
              portionLabel: grams == null ? c.portionLabel : `${grams} g`,
              estimated: false,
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
      setGramDrafts((prev) => {
        const next = { ...prev };
        delete next[index];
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
      setError("One line still needs a food or a weight. Fill it in, or remove it.");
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
        }, c.food!);
        if (!result.ok) {
          setError(result.error);
          return;
        }
      }
      onDone();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-sans text-sm text-muted">
        {supported
          ? "Say it like you would to a friend: “two eggs, a slice of toast and a banana”."
          : "This browser cannot hear speech, so type your meal instead. Example: “two eggs, a slice of toast and a banana”."}
      </p>

      <div className="flex flex-wrap gap-2">
        {supported ? (
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`min-h-11 rounded-2xl px-4 font-sans text-sm font-semibold ${
              listening ? "bg-fill text-ink" : "bg-ink text-card"
            }`}
            aria-pressed={listening}
          >
            {listening ? "Stop" : "Mic"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => findFoods(transcript)}
          disabled={pending || !transcript.trim()}
          className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold disabled:opacity-60"
        >
          {pending && !candidates ? "Finding…" : "Find foods"}
        </button>
      </div>

      <label className="flex flex-col gap-1 font-sans text-sm text-muted">
        What you ate
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={3}
          className="field rounded-2xl px-3 py-2 font-sans text-ink"
          placeholder="Speak or type here"
        />
      </label>

      {candidates ? (
        <ul className="flex flex-col gap-3">
          {candidates.map((c, i) => (
            <li
              key={`${c.segment.raw}-${i}`}
              className="surface-inset rounded-2xl p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 font-sans text-sm text-muted">“{c.segment.raw}”</p>
                <button
                  type="button"
                  onClick={() => removeLine(i)}
                  aria-label={`Remove ${c.segment.raw}`}
                  className="-my-2 -mr-1 min-h-11 shrink-0 px-2 text-sm font-medium text-muted"
                >
                  Remove
                </button>
              </div>
              {c.food ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="font-sans text-sm font-semibold text-ink">
                    {c.food.name}
                  </span>
                  <ConfidenceBadge confidence={c.food.confidence} />
                </div>
              ) : (
                <p className="mt-2 font-sans text-sm text-tomato">
                  {c.suggestions.length > 0
                    ? "No exact match. Pick the closest one, or remove this line."
                    : "No match. Try other words above, or remove this line."}
                </p>
              )}

              {c.suggestions.length > 1 || !c.food ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => pickSuggestion(i, s)}
                      className={`min-h-11 rounded-2xl px-2 font-sans text-xs font-semibold ${
                        c.food?.id === s.id
                          ? "border-ink bg-ink text-card"
                          : "border-ink bg-fill text-ink"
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
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={
                    gramDrafts[i] ?? (c.grams == null ? "" : String(c.grams))
                  }
                  onChange={(e) => {
                    const next = e.target.value.replace(/[^0-9.]/g, "");
                    setGramDrafts((prev) => ({ ...prev, [i]: next }));
                    updateGrams(i, next);
                  }}
                  className="field min-h-11 rounded-2xl px-3 font-sans text-ink"
                />
              </label>
              {c.portionLabel ? (
                <p className="mt-1 font-sans text-xs text-muted">
                  {c.estimated
                    ? `${c.portionLabel}, typical weight. Change it if yours was different.`
                    : c.portionLabel}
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
          className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : "Confirm & log"}
        </button>
      ) : null}

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <button
        type="button"
        onClick={onBack}
        className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
      >
        Back
      </button>
    </div>
  );
}
