import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { complaint, remarkOn, thingsToSay, type DaySoFar, type Tone, type Topic } from "./remarks";

const day = (over: Partial<DaySoFar> = {}): DaySoFar => ({
  hour: 20,
  tracksFood: true,
  tracksTraining: true,
  gaining: false,
  kcalEaten: 1500,
  kcalLeft: 700,
  proteinEaten: 140,
  proteinTarget: 150,
  steps: 9000,
  stepsGoal: 10_000,
  streakDays: 5,
  loggedToday: true,
  daysSinceWorkout: 1,
  ...over,
});
const topics = (over: Partial<DaySoFar>) => thingsToSay(day(over)).map((thing) => thing.topic);

describe("thingsToSay", () => {
  it("has nothing to say on a normal evening", () => {
    assert.deepEqual(topics({}), []);
  });

  it("says the number behind the joke", () => {
    const facts = thingsToSay(day({ proteinEaten: 62, steps: 1240, daysSinceWorkout: 5 }));
    assert.deepEqual(
      facts.map((thing) => thing.fact),
      ["Protein: 62 of 150 g", "Steps: 1,240 of 10,000", "Last workout: 5 days ago"],
    );
  });

  it("waits until the evening to judge the day", () => {
    assert.deepEqual(topics({ hour: 9, proteinEaten: 10, steps: 300, daysSinceWorkout: 9 }), []);
    const morning = { hour: 9, loggedToday: false, kcalEaten: 0, proteinEaten: 0 };
    assert.deepEqual(topics(morning), []);
    assert.deepEqual(topics({ ...morning, hour: 15 }), ["empty"]);
    assert.deepEqual(topics({ ...morning, hour: 21 }), ["streak"]);
    assert.deepEqual(topics({ ...morning, hour: 21, streakDays: 0 }), ["empty"]);
  });

  it("piles nothing on someone who went over", () => {
    assert.deepEqual(topics({ kcalLeft: -300, proteinEaten: 20, steps: 200 }), ["over"]);
    assert.deepEqual(topics({ kcalLeft: -40 }), []);
    assert.deepEqual(topics({ kcalLeft: -600, gaining: true }), []);
  });

  it("leaves out what people do not track", () => {
    assert.deepEqual(topics({ steps: 0 }), []);
    assert.deepEqual(topics({ tracksTraining: false, daysSinceWorkout: 9 }), []);
    assert.deepEqual(topics({ daysSinceWorkout: null }), []);
    assert.deepEqual(topics({ daysSinceWorkout: 200 }), []);
  });

  it("celebrates a full day and nothing else", () => {
    const full = { kcalEaten: 2195, kcalLeft: 5, proteinEaten: 155, steps: 10_400 };
    assert.deepEqual(topics({ ...full, daysSinceWorkout: 9 }), ["win"]);
    assert.deepEqual(topics({ ...full, kcalLeft: -60 }), ["win"]);
    assert.deepEqual(topics({ ...full, steps: 0 }), ["win"]);
    assert.deepEqual(topics({ ...full, steps: 3000 }), ["steps"]);
    assert.deepEqual(topics({ ...full, kcalLeft: -500 }), ["over"]);
  });
});

describe("lines", () => {
  const all: Topic[] = ["win", "over", "streak", "empty", "protein", "steps", "gym"];
  const tones: Tone[] = ["sweet", "cheeky", "savage"];

  it("fit the bubble and never mention weight or bodies", () => {
    for (const tone of tones) {
      for (const topic of all) {
        for (const turn of [0, 1]) {
          const text = remarkOn({ topic, fact: "x" }, tone, turn)!.text;
          assert.ok(text.length <= 45, text);
          assert.doesNotMatch(text, /\b(fat|weigh|weight|skinny|belly|thin|heavy|body)\b/i);
        }
      }
    }
  });

  it("change on the next turn", () => {
    const thing = { topic: "steps", fact: "Steps: 10 of 100" } as const;
    assert.notEqual(remarkOn(thing, "cheeky", 0)?.text, remarkOn(thing, "cheeky", 1)?.text);
  });

  it("complains from the third tap, and says nothing on quiet", () => {
    assert.equal(complaint(1, false, "cheeky"), null);
    assert.equal(complaint(3, false, "cheeky")?.text, "Do you mind?");
    assert.equal(complaint(0, true, "cheeky")?.text, "Great. Now there are two of you.");
    assert.equal(complaint(3, false, "quiet"), null);
    assert.equal(remarkOn({ topic: "win", fact: "x" }, "quiet", 0), null);
  });
});
