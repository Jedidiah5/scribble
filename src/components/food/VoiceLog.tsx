"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import { Scribby } from "@/components/mascot/Scribby";
import { FullScreen } from "@/components/ui/FullScreen";
import { countLabel, plural } from "@/lib/food/count-portions";
import { macrosForGrams } from "@/lib/food/macros";
import { addFoodAlias } from "@/lib/food/aliases";
import {
  resolveCandidateWithFood,
  resolveVoiceTranscript,
  type VoiceCandidate,
} from "@/lib/food/resolve-voice";
import { saveFoodLog } from "@/lib/food/save-log";
import type { FoodSummary, Meal } from "@/lib/food/types";
import { MealHeader } from "./MealHeader";
import { stepCount } from "./CountStepper";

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
  onMeal: (meal: Meal) => void;
  onDone: () => void;
  onBack: () => void;
};

type Line = VoiceCandidate & { key: number };

const SIZES = new Set(["small", "medium", "large"]);
const unitText = (unit: string, count: number) => (SIZES.has(unit) ? unit : plural(unit, count));

/** "2 × wrap" is 2 of something, so the amount can go up and down by one. */
function counted(line: VoiceCandidate): { count: number; unit: string; each: number } | null {
  const match = /^(\d+(?:\.\d+)?)\s*(?:×\s*)?([a-z].*)$/i.exec(line.portionLabel ?? "");
  const count = Number(match?.[1]);
  if (!match || !(count > 0) || !line.grams || /^(g|grams?|ml)$/i.test(match[2]!)) return null;
  const said = match[2]!;
  const unit = count !== 1 && !SIZES.has(said) && plural(said.replace(/s$/, ""), 2) === said ? said.replace(/s$/, "") : said;
  return { count, unit, each: line.grams / count };
}

const GRAM_STEP = 25;

export function VoiceLog({ userId, date, meal, onMeal, onDone, onBack }: Props) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => speechSupported(),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [wantsTyping, setWantsTyping] = useState(false);
  const [said, setSaid] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [openLine, setOpenLine] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finding, startFinding] = useTransition();
  const [saving, startSaving] = useTransition();
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const nextKey = useRef(1);
  const typing = wantsTyping || !supported;
  const found = lines.length > 0 && !listening && !finding && !typing;

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      // Leaving is not the end of a sentence.
      recognition.onend = recognition.onresult = recognition.onerror = null;
      recognition.stop();
    };
  }, []);

  function startListening() {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    setError(null);
    setSaid("");
    const recognition = new Ctor();
    recognition.lang = "en-GB";
    recognition.continuous = false;
    recognition.interimResults = true;
    let heard = "";
    let failed = false;
    recognition.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) parts.push(ev.results[i]![0].transcript);
      heard = parts.join(" ").trim();
      setSaid(heard);
    };
    recognition.onerror = (ev) => {
      failed = true;
      setListening(false);
      if (ev.error === "aborted") return;
      setError(
        ev.error === "not-allowed" || ev.error === "service-not-allowed"
          ? "Scribble can’t use your microphone. Allow it in your settings, or type instead."
          : ev.error === "network"
            ? "Hearing you needs the internet. Check your connection, or type instead."
            : "I didn’t hear anything. Tap and try again.",
      );
    };
    recognition.onend = () => {
      setListening(false);
      // No second tap: look the foods up as soon as they stop talking.
      if (heard) findFoods(heard);
      else if (!failed) setError("I didn’t hear anything. Tap and try again.");
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch (err) {
      console.info("The microphone did not start", err);
      setError("The microphone didn’t start. Try again, or type instead.");
    }
  }

  function findFoods(text: string) {
    const words = text.trim();
    if (!words) return;
    setError(null);
    startFinding(async () => {
      try {
        const resolved = await resolveVoiceTranscript(words, userId);
        if (resolved.length === 0) {
          setError("I couldn’t find a food in that. Try again.");
          return;
        }
        const fresh = resolved.map((row) => {
          const amount = counted(row);
          const portionLabel =
            amount && !SIZES.has(amount.unit) ? countLabel(amount.count, amount.unit) : row.portionLabel;
          return { ...row, portionLabel, key: nextKey.current++ };
        });
        setLines((now) => [...now, ...fresh]);
        setOpenLine(fresh.find((row) => !row.food)?.key ?? null);
        setSaid("");
        setWantsTyping(false);
      } catch (err) {
        console.info("Could not look up what was said", err);
        setError("Couldn’t look that up. Check your connection and try again.");
      }
    });
  }

  const change = (key: number, next: Partial<VoiceCandidate>) =>
    setLines((now) => now.map((line) => (line.key === key ? { ...line, ...next } : line)));

  function step(line: Line, by: 1 | -1) {
    const now = counted(line);
    if (!now) {
      const grams = Math.max(GRAM_STEP, Math.round(((line.grams ?? 0) + by * GRAM_STEP) / GRAM_STEP) * GRAM_STEP);
      change(line.key, { grams, portionLabel: `${grams} g`, estimated: false });
      return;
    }
    const count = Number(stepCount(String(now.count), by));
    change(line.key, {
      grams: Math.round(now.each * count * 10) / 10,
      portionLabel: SIZES.has(now.unit) ? `${count} ${now.unit}` : countLabel(count, now.unit),
    });
  }

  function swapFood(line: Line, food: FoodSummary) {
    startFinding(async () => {
      try {
        const updated = await resolveCandidateWithFood(line, food);
        change(line.key, updated);
        setOpenLine(null);
        const spoken = line.segment.foodQuery.toLowerCase();
        if (spoken && food.name.toLowerCase() !== spoken && !food.aliases.some((a) => a.toLowerCase() === spoken)) {
          await addFoodAlias({ foodId: food.id, alias: spoken });
        }
      } catch (err) {
        console.info("Could not change the food", err);
        setError("Couldn’t change that food. Try again.");
      }
    });
  }

  function addAll() {
    const missing = lines.find((line) => !line.food || !line.grams);
    if (missing) {
      setOpenLine(missing.key);
      setError("One food still needs a match. Pick one, or remove it.");
      return;
    }
    setError(null);
    startSaving(async () => {
      for (const line of lines) {
        const result = await saveFoodLog(
          { date, meal, foodId: line.food!.id, grams: line.grams!, portionLabel: line.portionLabel },
          line.food!,
        );
        if (!result.ok) {
          setError(result.error);
          return;
        }
        // Saved ones leave the list, so trying again does not add them twice.
        setLines((now) => now.filter((row) => row.key !== line.key));
      }
      onDone();
    });
  }

  const total = lines.reduce(
    (sum, line) => sum + (line.food && line.grams ? macrosForGrams(line.food, line.grams).kcal : 0),
    0,
  );

  return (
    <FullScreen label="Say what you ate">
      <MealHeader meal={meal} onBack={onBack} onMeal={onMeal} />

      {found || saving ? (
        <ul className="mt-5 flex flex-1 flex-col gap-2.5">
          {lines.map((line) => (
            <FoundFood
              key={line.key}
              line={line}
              open={openLine === line.key}
              onToggle={() => setOpenLine(openLine === line.key ? null : line.key)}
              onStep={(by) => step(line, by)}
              onGrams={(grams) => change(line.key, { grams, portionLabel: grams ? `${grams} g` : null, estimated: false })}
              onSwap={(food) => swapFood(line, food)}
              onRemove={() => setLines((now) => now.filter((row) => row.key !== line.key))}
            />
          ))}
        </ul>
      ) : typing ? (
        <form
          className="mt-8 flex flex-1 flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            findFoods(said);
          }}
        >
          <label htmlFor="typed-meal" className="text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-ink">
            What did you eat?
          </label>
          <textarea
            id="typed-meal"
            value={said}
            onChange={(event) => setSaid(event.target.value)}
            rows={3}
            placeholder="One wrap of eba, egusi soup and two pieces of chicken"
            className="field w-full rounded-[1.5rem] px-5 py-4 text-[17px]"
          />
          <button
            type="submit"
            disabled={finding || !said.trim()}
            className="min-h-14 rounded-full bg-ink text-base font-semibold text-card disabled:opacity-40"
          >
            {finding ? "Finding your food…" : "Find my food"}
          </button>
        </form>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center">
          <Scribby size={92} onFrame={(pal) => listening && pal.look(0, -1.3)} />
          {listening || finding ? (
            <>
              <p
                aria-live="polite"
                className="min-h-[6.25rem] text-balance text-[28px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink"
              >
                {said || "I’m listening"}
              </p>
              {finding ? (
                <p role="status" className="text-base text-muted">Finding your food</p>
              ) : (
                <Wave />
              )}
            </>
          ) : (
            <>
              <p className="text-balance text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-ink">
                What did you eat?
              </p>
              <p className="mt-1.5 text-balance text-base text-muted">
                “One wrap of eba, egusi soup and two pieces of chicken.”
              </p>
            </>
          )}
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-3 text-center text-[15px] text-tomato">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-0 -mx-4 -mb-[max(1.25rem,env(safe-area-inset-bottom))] mt-4 flex flex-col items-center gap-2.5 bg-paper px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        {found || saving ? (
          <div className="flex w-full items-center justify-between gap-3">
            <p className="text-[15px] leading-tight text-muted">
              <b className="block text-3xl font-bold tracking-[-0.04em] tabular-nums text-ink">
                {Math.round(total).toLocaleString("en-GB")}
              </b>
              kcal
            </p>
            <button
              type="button"
              onClick={addAll}
              disabled={saving}
              className="min-h-14 max-w-[13.5rem] flex-1 rounded-full bg-ink px-4 text-base font-semibold text-card disabled:opacity-60"
            >
              {saving ? "Adding…" : `Add to ${meal}`}
            </button>
          </div>
        ) : null}
        {typing && !found ? null : (
          <div className={`flex items-center gap-3 ${found || saving ? "" : "flex-col"}`}>
            <button
              type="button"
              onClick={supported ? (listening ? () => recognitionRef.current?.stop() : startListening) : () => setWantsTyping(true)}
              disabled={finding || saving}
              aria-label={listening ? "Stop listening" : found ? "Add something else" : "Start talking"}
              className={`relative grid place-items-center rounded-full disabled:opacity-40 ${
                found || saving ? "size-14 bg-card text-ink" : "size-[88px] bg-ink text-card"
              } ${listening ? "mic-on" : ""}`}
            >
              {listening ? (
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                  <rect x="5" y="5" width="14" height="14" rx="4" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width={found || saving ? 24 : 34} height={found || saving ? 24 : 34} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                  <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
                </svg>
              )}
            </button>
            <span aria-hidden="true" className="text-base font-semibold text-ink">
              {listening ? "Tap when you’re done" : found || saving ? "Add something else" : "Tap and talk"}
            </span>
          </div>
        )}
        {supported && !found && !saving && !listening ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setWantsTyping(!wantsTyping);
            }}
            className="min-h-11 px-4 text-[15px] font-medium text-muted"
          >
            {wantsTyping ? "Talk instead" : "Type instead"}
          </button>
        ) : null}
      </div>
    </FullScreen>
  );
}

function Wave() {
  return (
    <div aria-hidden="true" className="voice-wave mt-2 flex h-11 items-center gap-[5px]">
      {Array.from({ length: 11 }, (_, i) => (
        <i key={i} style={{ animationDelay: `${-((i * 7) % 11) * 90}ms` }} />
      ))}
    </div>
  );
}

function FoundFood({
  line,
  open,
  onToggle,
  onStep,
  onGrams,
  onSwap,
  onRemove,
}: {
  line: Line;
  open: boolean;
  onToggle: () => void;
  onStep: (by: 1 | -1) => void;
  onGrams: (grams: number | null) => void;
  onSwap: (food: FoodSummary) => void;
  onRemove: () => void;
}) {
  const amount = counted(line);
  const others = line.suggestions.filter((food) => food.id !== line.food?.id);
  const name = line.food?.name ?? `“${line.segment.raw}”`;
  return (
    <li className="rise rounded-[1.5rem] bg-card px-4 py-3.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="press-none flex min-h-8 w-full items-baseline justify-between gap-3 text-left"
      >
        <span className="min-w-0 text-lg font-bold leading-snug tracking-[-0.02em] text-ink">{name}</span>
        <span className={`shrink-0 text-base font-semibold tabular-nums ${line.food ? "text-ink" : "text-tomato"}`}>
          {line.food && line.grams
            ? `${Math.round(macrosForGrams(line.food, line.grams).kcal).toLocaleString("en-GB")} kcal`
            : "No match"}
        </span>
      </button>

      {line.food ? (
        <div className="mt-2 flex items-center justify-between rounded-full bg-fill p-[3px]">
          <StepButton label={`Less ${name}`} path="M5 10h10" onClick={() => onStep(-1)} />
          <span className="min-w-0 truncate px-2 text-base text-muted">
            <b className="font-bold text-ink">{amount ? amount.count : (line.grams ?? 0)}</b>{" "}
            {amount ? unitText(amount.unit, amount.count) : "g"}
          </span>
          <StepButton label={`More ${name}`} path="M10 5v10M5 10h10" onClick={() => onStep(1)} />
        </div>
      ) : null}

      {open ? (
        <div className="fade-in mt-3 flex flex-col gap-3">
          {others.length > 0 ? (
            <div>
              <p className="text-[15px] text-muted">{line.food ? "Not this one?" : "Did you mean one of these?"}</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {others.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => onSwap(food)}
                    className="min-h-11 rounded-[1.25rem] bg-fill px-3.5 py-2 text-left text-[15px] font-semibold text-ink"
                  >
                    {food.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            {line.food ? (
              <label className="flex items-center gap-2 text-[15px] text-muted">
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  defaultValue={line.grams ?? ""}
                  key={line.grams}
                  onBlur={(event) => {
                    const grams = Number(event.target.value.replace(",", "."));
                    if (grams > 0 && grams !== line.grams) onGrams(grams);
                  }}
                  className="min-h-11 w-20 rounded-2xl border border-transparent bg-fill px-3 text-center text-base font-semibold tabular-nums text-ink"
                />
                {line.estimated ? "grams, a typical size" : "grams"}
              </label>
            ) : (
              <span />
            )}
            <button type="button" onClick={onRemove} className="min-h-11 px-2 text-[15px] font-semibold text-tomato">
              Remove
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function StepButton({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-ink"
    >
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d={path} />
      </svg>
    </button>
  );
}
