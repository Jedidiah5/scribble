import type { Tone } from "./remarks";

/** What Scribby says while he plans a week. Never about anyone's body. */
export type CoachMoment =
  | "offer"
  | "place"
  | "level"
  | "focus"
  | "cardio"
  | "tooMany"
  | "done"
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6;

const LINES: Record<Exclude<Tone, "quiet">, Record<CoachMoment, string>> = {
  sweet: {
    offer: "Not sure where to start? I’ll plan your week.",
    place: "Let’s find what suits you.",
    level: "Everyone starts somewhere.",
    focus: "Anything you’d love to work on?",
    cardio: "Only if you enjoy it.",
    tooMany: "Three days is lovely to start with.",
    done: "All yours. I’m rooting for you!",
    1: "One day is a great start.",
    2: "Two days. Lovely.",
    3: "Three is just right.",
    4: "Four! You’ve got this.",
    5: "Five! Remember to rest too.",
    6: "Six! Please take that day off.",
  },
  cheeky: {
    offer: "Not sure what to do in here? I’ll plan your week.",
    place: "I can’t lift. I can plan, though.",
    level: "No judging. I’ve never lifted a thing.",
    focus: "Pick a favourite. I won’t tell the others.",
    cardio: "I don’t have legs, so it’s a no from me.",
    tooMany: "You’ve been here five minutes.",
    done: "Done. That was your last excuse.",
    1: "One day? Better than none.",
    2: "Two. Simple. I like it.",
    3: "Three. The sweet spot.",
    4: "Four? Someone’s serious.",
    5: "Five. Do you live there?",
    6: "Six? I need a lie down.",
  },
  savage: {
    offer: "You look lost. I’ll plan your week.",
    place: "Wherever there are no excuses.",
    level: "Be honest. I’ll find out anyway.",
    focus: "Go on, what are you avoiding?",
    cardio: "Running to the fridge doesn’t count.",
    tooMany: "Big talk for day one.",
    done: "There. Now you’ve got no excuse.",
    1: "One day. Don’t strain yourself.",
    2: "Two. Bold of you.",
    3: "Three. I’ll believe it when I see it.",
    4: "Four. We’ll see by Thursday.",
    5: "Five. Who are you trying to impress?",
    6: "Six. See you in two.",
  },
};

/** Null when he is set to Quiet. */
export const coachLine = (moment: CoachMoment, tone: Tone): string | null =>
  tone === "quiet" ? null : LINES[tone][moment];
