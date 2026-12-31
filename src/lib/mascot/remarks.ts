/** What Scribby says. He jokes about habits, never about anyone's body or weight. */
export type Tone = "sweet" | "cheeky" | "savage" | "quiet";
type SpokenTone = Exclude<Tone, "quiet">;

export type Topic = "win" | "over" | "streak" | "empty" | "protein" | "steps" | "gym";

export type Remark = {
  topic: Topic | "tapped";
  /** The fact he is reacting to, so the joke makes sense on its own. */
  fact: string | null;
  text: string;
};

export type DaySoFar = {
  /** Local hour, 0 to 23. */
  hour: number;
  tracksFood: boolean;
  tracksTraining: boolean;
  gaining: boolean;
  kcalEaten: number;
  kcalLeft: number;
  proteinEaten: number;
  proteinTarget: number;
  steps: number;
  stepsGoal: number;
  streakDays: number;
  loggedToday: boolean;
  /** Null when they have never finished a workout here. */
  daysSinceWorkout: number | null;
};

const AFTERNOON = 14;
const EVENING = 18;
/** Nobody lands on their calories exactly. */
const CLOSE_ENOUGH = 0.9;
/** A little over is normal, and not worth a word. */
const OVER_KCAL = 100;
const LOW_PROTEIN = 0.7;
const LOW_STEPS = 0.5;
/** Shorter than this is just rest. Longer than the second, they have moved on. */
const MISSED_GYM_DAYS = [4, 45] as const;

const count = (value: number) => Math.round(value).toLocaleString("en-GB");

/** Everything he could bring up right now, most important first. */
export function thingsToSay(day: DaySoFar): { topic: Topic; fact: string }[] {
  const over = !day.gaining && day.tracksFood ? -day.kcalLeft : 0;
  const fed =
    day.tracksFood &&
    day.proteinTarget > 0 &&
    day.proteinEaten >= day.proteinTarget &&
    day.kcalEaten >= (day.kcalEaten + day.kcalLeft) * CLOSE_ENOUGH;
  const walked = day.steps >= day.stepsGoal;
  if (fed && over <= OVER_KCAL && (walked || day.steps <= 0)) {
    return [
      {
        topic: "win",
        fact: walked ? "Calories, protein and steps: done" : "Calories and protein: done",
      },
    ];
  }
  // Nothing else gets piled on top of this one.
  if (over > OVER_KCAL) return [{ topic: "over", fact: `${count(over)} kcal over today` }];

  const evening = day.hour >= EVENING;
  const things: { topic: Topic; fact: string }[] = [];
  if (day.tracksFood && !day.loggedToday && day.kcalEaten <= 0) {
    if (evening && day.streakDays >= 2) {
      things.push({ topic: "streak", fact: `${day.streakDays}-day streak ends tonight` });
    } else if (day.hour >= AFTERNOON) {
      things.push({ topic: "empty", fact: "No food logged today" });
    }
  }
  if (!evening) return things;

  if (
    day.tracksFood &&
    day.proteinEaten > 0 &&
    day.proteinEaten < day.proteinTarget * LOW_PROTEIN
  ) {
    things.push({
      topic: "protein",
      fact: `Protein: ${count(day.proteinEaten)} of ${count(day.proteinTarget)} g`,
    });
  }
  // Zero usually means they do not count steps at all.
  if (day.steps > 0 && day.steps < day.stepsGoal * LOW_STEPS) {
    things.push({
      topic: "steps",
      fact: `Steps: ${count(day.steps)} of ${count(day.stepsGoal)}`,
    });
  }
  const away = day.daysSinceWorkout;
  if (
    day.tracksTraining &&
    away != null &&
    away >= MISSED_GYM_DAYS[0] &&
    away <= MISSED_GYM_DAYS[1]
  ) {
    things.push({ topic: "gym", fact: `Last workout: ${away} days ago` });
  }
  return things;
}

const LINES: Record<SpokenTone, Record<Topic, readonly string[]>> = {
  sweet: {
    win: ["You did it! I’m so proud.", "Look at you go!"],
    over: ["It’s one day. You’re doing great.", "Tomorrow’s a fresh page."],
    streak: ["One food keeps it going.", "Don’t forget us tonight!"],
    empty: ["I saved you a page. What did you have?", "Tell me about lunch?"],
    protein: ["A bit more and you’re there.", "Got room for some eggs?"],
    steps: ["Fancy a little walk?", "A short stroll would help."],
    gym: ["Rest is good too. See you soon?", "It’ll be nice to be back."],
  },
  cheeky: {
    win: ["Fine. I’m impressed.", "Okay, show off."],
    over: ["Good meal? Good. On we go.", "One big day never hurt anyone."],
    streak: ["Log something. I’m not starting over.", "Your streak is sweating. You’re not."],
    empty: ["So we’re just not writing it down?", "My page is blank. Suspicious."],
    protein: ["Your protein called. It’s lonely.", "That was a snack. Where’s the chicken?"],
    steps: ["The fridge and back doesn’t count.", "Your shoes miss you."],
    gym: ["The dumbbells asked about you.", "Let me guess, it was leg day."],
  },
  savage: {
    win: ["Who are you and what did you do with them?", "I had a whole insult ready. Annoying."],
    over: ["No jokes. You’re fine. See you tomorrow.", "Even I’m not mean about this one."],
    streak: ["One food. That’s all I ask. One.", "Go on then. Break my heart."],
    empty: ["Did you forget the app, or just me?", "Not logging it doesn’t make it zero."],
    protein: ["That’s not protein. That’s a rumour.", "Your muscles filed a complaint."],
    steps: ["I’ve got no legs and I moved more.", "Your phone thinks you’re furniture."],
    gym: ["You pay for that gym, right? Just checking.", "The gym changed its locks. Didn’t notice?"],
  },
};

/** After three taps, after five, and once he is dizzy. */
const TAPPED: Record<SpokenTone, readonly [string, string, string]> = {
  sweet: ["Hehe, that tickles.", "Okay, okay, I’m awake!", "Everything is spinning…"],
  cheeky: ["Do you mind?", "I’m a mascot, not a doorbell.", "Great. Now there are two of you."],
  savage: ["Touch me again. I dare you.", "This is why I have trust issues.", "I’m telling your coach."],
};

/** `turn` picks the line, so he does not repeat himself. */
export function remarkOn(
  thing: { topic: Topic; fact: string },
  tone: Tone,
  turn: number,
): Remark | null {
  if (tone === "quiet") return null;
  const lines = LINES[tone][thing.topic];
  return { ...thing, text: lines[turn % lines.length] ?? lines[0]! };
}

/** `taps` is quick taps in a row. He only minds from the third. */
export function complaint(taps: number, dizzy: boolean, tone: Tone): Remark | null {
  if (tone === "quiet") return null;
  const at = dizzy ? 2 : taps === 5 ? 1 : taps === 3 ? 0 : null;
  return at == null ? null : { topic: "tapped", fact: null, text: TAPPED[tone][at] };
}
