"use client";

import { Segmented } from "@/components/ui/Segmented";
import type { Tone } from "@/lib/mascot/remarks";
import { saveTone, useTone } from "@/lib/mascot/tone";

const TONES = [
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

/** How Scribby talks to you on Today. */
export function ScribbyTone() {
  const tone = useTone();
  return (
    <section className="surface p-5">
      <h2 className="text-xl font-bold tracking-tight text-ink">Scribby’s attitude</h2>
      <p className="mt-1 text-[15px] text-muted">{SOUNDS_LIKE[tone]}</p>
      <Segmented
        className="mt-4"
        label="Scribby’s attitude"
        onCard
        options={TONES}
        value={tone}
        onChange={saveTone}
      />
    </section>
  );
}
