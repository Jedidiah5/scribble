"use client";

import type { Tone } from "@/lib/mascot/remarks";
import { saveTone, useTone } from "@/lib/mascot/tone";
import { PickList } from "./PickList";

export const TONES = [
  { id: "sweet", label: "Sweet" },
  { id: "cheeky", label: "Cheeky" },
  { id: "savage", label: "Savage" },
  { id: "quiet", label: "Quiet" },
] as const satisfies readonly { id: Tone; label: string }[];

const SOUNDS_LIKE: Record<Tone, string> = {
  sweet: "“Fancy a little walk?”",
  cheeky: "“The fridge and back doesn’t count.”",
  savage: "“I’ve got no legs and I moved more.”",
  quiet: "He says nothing at all.",
};

/** How Scribby talks to you on Today. It stays open, so you can hear each one. */
export function ScribbyTone() {
  const tone = useTone();
  return (
    <PickList title="Scribby’s attitude" detail={SOUNDS_LIKE[tone]} options={TONES} value={tone} onPick={saveTone} />
  );
}
