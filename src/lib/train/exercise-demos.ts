/** Scribble library names mapped to TalktoFit clip ids (MIT). */

import type { FigureSex } from "./figure-sex";

export const TALKTOFIT_DATA_BASE =
  "https://cdn.jsdelivr.net/gh/cihataykas/talktofit-3d-exercises@v2.2.4/data";

/** Seeded lifts with no TalktoFit clip. Keep this list explicit for the coverage test. */
export const NO_DEMO_EXERCISES = ["Ab Wheel Rollout"] as const;

export type DemoMuscle = { name: string; share: number };

export type ExerciseDemoInfo = {
  clipId: string;
  demoName: string;
  muscles: DemoMuscle[];
  steps: string[];
};

const DEMOS: Record<string, ExerciseDemoInfo> = {
  "Barbell Bench Press": {
    clipId: "barbell-bench-press",
    demoName: "Barbell Bench Press",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.6 }, { name: "Triceps", share: 0.6 }],
    steps: ["Lie on the bench with eyes under the bar and feet planted.", "Grip a little wider than the shoulders and unrack with straight wrists.", "Lower the bar to mid-chest with elbows about 45 degrees from the body.", "Press up until the arms are straight, without bouncing off the chest."],
  },
  "Incline Dumbbell Press": {
    clipId: "dumbbell-incline-bench-press",
    demoName: "Dumbbell Incline Bench Press",
    muscles: [{ name: "Chest", share: 0.9 }, { name: "Front Delts", share: 0.8 }, { name: "Triceps", share: 0.6 }],
    steps: ["Set the bench to a low incline and sit back with a dumbbell in each hand.", "Start with the weights above the upper chest, wrists stacked over elbows.", "Lower until the elbows are just below the bench line.", "Press up and slightly in, keeping the shoulder blades set."],
  },
  "Dumbbell Fly": {
    clipId: "dumbbell-chest-fly",
    demoName: "Dumbbell Chest Fly",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.5 }, { name: "Biceps", share: 0.25 }],
    steps: ["Lie on a flat bench with a dumbbell in each hand above the chest.", "Keep a soft bend in the elbows and open the arms in a wide arc.", "Stop when you feel a stretch across the chest, not a shoulder pinch.", "Bring the weights back together over the chest."],
  },
  "Cable Crossover": {
    clipId: "cable-pec-fly",
    demoName: "Cable Pec Fly",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.5 }],
    steps: ["Set both cables high or at chest height and take a staggered stance.", "Step forward so the cables pull the arms slightly back.", "Sweep the handles together in front of the chest with a small elbow bend.", "Return with control until the chest stretches."],
  },
  "Push-Up": {
    clipId: "push-up",
    demoName: "Push Up",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Triceps", share: 0.8 }, { name: "Front Delts", share: 0.7 }, { name: "Core", share: 0.4 }],
    steps: ["Place hands under the shoulders and set a straight line from head to heels.", "Lower the chest toward the floor with elbows about 45 degrees out.", "Keep the hips from sagging or piking.", "Press back up to a strong plank."],
  },
  "Chest Dip": {
    clipId: "parallel-bar-dips",
    demoName: "Parallel Bar Dips",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Triceps", share: 0.9 }, { name: "Front Delts", share: 0.6 }],
    steps: ["Hold the parallel bars with arms straight and shoulders down.", "Lean the torso slightly forward.", "Lower until the upper arms are about parallel to the floor.", "Press back up without shrugging the shoulders."],
  },
  "Conventional Deadlift": {
    clipId: "barbell-deadlift",
    demoName: "Barbell Deadlift",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.9 }, { name: "Lower Back", share: 0.75 }, { name: "Quads", share: 0.6 }, { name: "Upper Back", share: 0.45 }, { name: "Traps", share: 0.4 }, { name: "Forearms", share: 0.4 }],
    steps: ["Stand with the bar over mid-foot and shins close to the bar.", "Hinge and grip just outside the legs, chest up, back flat.", "Push the floor away and stand tall, keeping the bar close.", "Hinge back down with the bar tracking the legs."],
  },
  "Barbell Row": {
    clipId: "barbell-bent-over-row",
    demoName: "Barbell Bent Over Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Hinge until the torso is near parallel, bar hanging under the shoulders.", "Brace the trunk and pull the bar toward the lower ribs.", "Squeeze the shoulder blades without jerking the torso up.", "Lower the bar with control to a full hang."],
  },
  "Lat Pulldown": {
    clipId: "lat-pulldown",
    demoName: "Lat Pulldown",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Upper Back", share: 0.7 }, { name: "Biceps", share: 0.6 }, { name: "Rear Delts", share: 0.4 }, { name: "Forearms", share: 0.4 }, { name: "Traps", share: 0.3 }],
    steps: ["Sit tall and grip the bar wider than the shoulders.", "Pull the bar to the upper chest while the elbows drive down.", "Keep the torso from swinging back.", "Return until the arms are long and the lats stretch."],
  },
  "Seated Cable Row": {
    clipId: "machine-seated-cable-row",
    demoName: "Machine Seated Cable Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Sit with feet braced and a tall chest.", "Pull the handle to the lower ribs, elbows close.", "Pause briefly with the shoulder blades together.", "Reach forward without rounding the lower back."],
  },
  "Pull-Up": {
    clipId: "pull-ups",
    demoName: "Pull Ups",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Upper Back", share: 0.8 }, { name: "Biceps", share: 0.7 }, { name: "Rear Delts", share: 0.4 }, { name: "Forearms", share: 0.5 }, { name: "Traps", share: 0.3 }],
    steps: ["Hang from the bar with an overhand grip, shoulders active.", "Pull the chest toward the bar, elbows down and in.", "Keep the legs quiet rather than kipping.", "Lower to a full hang with control."],
  },
  "Chin-Up": {
    clipId: "chin-ups",
    demoName: "Chin Ups",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Biceps", share: 0.9 }, { name: "Upper Back", share: 0.7 }, { name: "Forearms", share: 0.5 }, { name: "Chest", share: 0.2 }],
    steps: ["Hang with an underhand grip about shoulder width.", "Pull until the chin clears the bar.", "Keep the ribs down and avoid swinging.", "Lower slowly to straight arms."],
  },
  "Face Pull": {
    clipId: "cable-rope-face-pulls",
    demoName: "Cable Rope Face Pulls",
    muscles: [{ name: "Rear Delts", share: 1.0 }, { name: "Upper Back", share: 0.8 }, { name: "Traps", share: 0.7 }, { name: "Biceps", share: 0.3 }],
    steps: ["Set a rope at upper-chest height and step back.", "Pull the rope toward the face, hands splitting apart.", "Finish with the elbows high and the upper back squeezed.", "Return until the arms are long."],
  },
  "Dumbbell Row": {
    clipId: "dumbbell-row-bilateral",
    demoName: "Dumbbell Row Bilateral",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Place one knee and hand on a bench, other foot on the floor.", "Hold a dumbbell under the shoulder with a flat back.", "Row the weight to the hip, elbow close to the body.", "Lower to a full stretch without twisting the torso."],
  },
  "Overhead Press": {
    clipId: "barbell-overhead-press",
    demoName: "Barbell Overhead Press",
    muscles: [{ name: "Front Delts", share: 1.0 }, { name: "Side Delts", share: 0.7 }, { name: "Triceps", share: 0.7 }, { name: "Traps", share: 0.3 }],
    steps: ["Stand with the bar at the front of the shoulders.", "Brace the trunk and squeeze the glutes.", "Press the bar overhead until the arms are straight.", "Lower to the shoulders with the bar close to the face."],
  },
  "Dumbbell Shoulder Press": {
    clipId: "standing-dumbbell-overhead-press",
    demoName: "Standing Dumbbell Overhead Press",
    muscles: [{ name: "Front Delts", share: 1.0 }, { name: "Side Delts", share: 0.7 }, { name: "Triceps", share: 0.7 }, { name: "Traps", share: 0.3 }],
    steps: ["Stand or sit tall with dumbbells at shoulder height.", "Press both weights overhead without flaring the ribs.", "Stop with the arms straight and the bells over the shoulders.", "Lower with control to the start."],
  },
  "Lateral Raise": {
    clipId: "dumbbell-lateral-raise",
    demoName: "Dumbbell Lateral Raise",
    muscles: [{ name: "Side Delts", share: 1.0 }, { name: "Front Delts", share: 0.4 }, { name: "Traps", share: 0.4 }],
    steps: ["Stand with a dumbbell in each hand at the sides.", "Raise the arms out to the sides to about shoulder height.", "Keep a soft elbow and avoid swinging the torso.", "Lower slowly."],
  },
  "Rear Delt Fly": {
    clipId: "dumbbell-rear-delt-fly",
    demoName: "Dumbbell Rear Delt Fly",
    muscles: [{ name: "Rear Delts", share: 1.0 }, { name: "Upper Back", share: 0.7 }, { name: "Traps", share: 0.4 }, { name: "Side Delts", share: 0.4 }],
    steps: ["Hinge forward with a dumbbell in each hand.", "Raise the arms out to the sides with a slight elbow bend.", "Squeeze the rear shoulders without shrugging.", "Lower with control."],
  },
  "Arnold Press": {
    clipId: "arnold-press",
    demoName: "Arnold Press",
    muscles: [{ name: "Front Delts", share: 1.0 }, { name: "Side Delts", share: 0.7 }, { name: "Triceps", share: 0.7 }, { name: "Traps", share: 0.3 }],
    steps: ["Start with dumbbells in front of the shoulders, palms facing you.", "Press up while rotating the palms to face forward.", "Finish overhead with arms straight.", "Reverse the rotation on the way down."],
  },
  "Back Squat": {
    clipId: "barbell-squat",
    demoName: "Barbell Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Adductors", share: 0.5 }, { name: "Lower Back", share: 0.4 }, { name: "Hamstrings", share: 0.35 }],
    steps: ["Set the bar on the upper back and stand with feet about shoulder width.", "Brace, then sit down between the hips.", "Keep the knees tracking over the toes.", "Drive up through the whole foot to standing."],
  },
  "Front Squat": {
    clipId: "front-squat",
    demoName: "Front Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.8 }, { name: "Adductors", share: 0.4 }, { name: "Core", share: 0.4 }, { name: "Upper Back", share: 0.35 }],
    steps: ["Rest the bar on the front of the shoulders with elbows high.", "Brace and squat down, keeping the torso upright.", "Keep the knees tracking the toes.", "Stand up without the elbows dropping."],
  },
  "Leg Press": {
    clipId: "machine-leg-press",
    demoName: "Machine Leg Press",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.8 }, { name: "Adductors", share: 0.4 }, { name: "Hamstrings", share: 0.35 }],
    steps: ["Sit with the back flat on the pad and feet on the platform.", "Lower the sled until the knees bend comfortably.", "Keep the lower back on the pad.", "Press through the whole foot without locking the knees hard."],
  },
  "Walking Lunge": {
    clipId: "walking-lunge",
    demoName: "Walking Lunge",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Hamstrings", share: 0.45 }, { name: "Adductors", share: 0.4 }, { name: "Calves", share: 0.3 }],
    steps: ["Stand tall with dumbbells at the sides.", "Step forward and lower until both knees are near 90 degrees.", "Push through the front foot and step the back leg through.", "Keep the torso upright on each step."],
  },
  "Romanian Deadlift": {
    clipId: "barbell-romanian-deadlift",
    demoName: "Barbell Romanian Deadlift",
    muscles: [{ name: "Hamstrings", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Lower Back", share: 0.65 }, { name: "Adductors", share: 0.4 }, { name: "Forearms", share: 0.35 }, { name: "Upper Back", share: 0.3 }],
    steps: ["Hold the bar at the hips with a soft knee bend.", "Hinge back, sliding the bar down the thighs.", "Stop when the hamstrings are loaded and the back is still flat.", "Drive the hips forward to stand."],
  },
  "Leg Curl": {
    clipId: "lying-leg-curl",
    demoName: "Lying Leg Curl",
    muscles: [{ name: "Hamstrings", share: 1.0 }, { name: "Calves", share: 0.35 }, { name: "Glutes", share: 0.3 }],
    steps: ["Lie face down on the machine with the pad above the heels.", "Curl the heels toward the glutes without lifting the hips.", "Pause briefly at the top.", "Lower until the legs are long."],
  },
  "Leg Extension": {
    clipId: "machine-leg-extension",
    demoName: "Machine Leg Extension",
    muscles: [{ name: "Quads", share: 1.0 }],
    steps: ["Sit with the pad on the lower shins and the back against the seat.", "Extend the knees until the legs are straight.", "Pause without slamming the stack.", "Lower with control."],
  },
  "Hip Thrust": {
    clipId: "barbell-hip-thrust",
    demoName: "Barbell Hip Thrust",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.7 }, { name: "Quads", share: 0.3 }, { name: "Core", share: 0.3 }],
    steps: ["Sit with the upper back on a bench and the bar over the hips.", "Plant the feet so the shins are vertical at the top.", "Drive the hips up until the torso is parallel to the floor.", "Lower with control without over-arching the back."],
  },
  "Standing Calf Raise": {
    clipId: "standing-calf-raise-machine",
    demoName: "Standing Calf Raise (Machine)",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Stand on the machine with the balls of the feet on the platform.", "Lower the heels for a full stretch.", "Rise onto the toes as high as you can.", "Pause, then lower slowly."],
  },
  "Seated Calf Raise": {
    clipId: "seated-calf-raise",
    demoName: "Seated Calf Raise",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Sit with the pad on the thighs and the balls of the feet on the platform.", "Lower the heels into a stretch.", "Press up onto the toes.", "Pause at the top and lower slowly."],
  },
  "Barbell Curl": {
    clipId: "barbell-curl",
    demoName: "Barbell Curl",
    muscles: [{ name: "Biceps", share: 1.0 }, { name: "Forearms", share: 0.5 }],
    steps: ["Stand tall with the bar at the thighs, palms forward.", "Curl the bar up without swinging the torso.", "Squeeze at the top with the elbows still by the sides.", "Lower until the arms are straight."],
  },
  "Dumbbell Curl": {
    clipId: "dumbbell-curl",
    demoName: "Dumbbell Curl",
    muscles: [{ name: "Biceps", share: 1.0 }, { name: "Forearms", share: 0.5 }],
    steps: ["Stand with a dumbbell in each hand, palms forward.", "Curl both weights up, keeping the elbows still.", "Avoid leaning back to finish the rep.", "Lower to straight arms."],
  },
  "Hammer Curl": {
    clipId: "dumbbell-hammer-curl",
    demoName: "Dumbbell Hammer Curl",
    muscles: [{ name: "Biceps", share: 0.9 }, { name: "Forearms", share: 0.8 }],
    steps: ["Hold dumbbells with palms facing each other.", "Curl up without rotating the wrists.", "Keep the elbows close to the body.", "Lower with control."],
  },
  "Tricep Pushdown": {
    clipId: "cable-bar-pushdown",
    demoName: "Cable Bar Pushdown",
    muscles: [{ name: "Triceps", share: 1.0 }, { name: "Forearms", share: 0.25 }],
    steps: ["Stand at a high cable with a bar or handle.", "Pin the elbows to the sides.", "Push down until the arms are straight.", "Return until the forearms are about parallel to the floor."],
  },
  "Overhead Tricep Extension": {
    clipId: "dumbbell-seated-overhead-tricep-extension",
    demoName: "Dumbbell Seated Overhead Tricep Extension",
    muscles: [{ name: "Triceps", share: 1.0 }],
    steps: ["Hold one dumbbell overhead with both hands.", "Bend the elbows to lower the weight behind the head.", "Keep the upper arms mostly still.", "Extend back to straight arms."],
  },
  "Skull Crusher": {
    clipId: "barbell-skullcrusher",
    demoName: "Barbell Skullcrusher",
    muscles: [{ name: "Triceps", share: 1.0 }],
    steps: ["Lie on a bench holding a bar over the chest.", "Bend the elbows to lower the bar toward the forehead or just behind.", "Keep the upper arms from flaring wide.", "Extend the elbows to press the bar back up."],
  },
  "Plank": {
    clipId: "front-plank-on-elbows",
    demoName: "Front Plank on Elbows",
    muscles: [{ name: "Core", share: 1.0 }, { name: "Front Delts", share: 0.4 }, { name: "Glutes", share: 0.3 }, { name: "Quads", share: 0.3 }],
    steps: ["Set the elbows under the shoulders and the body in one line.", "Squeeze the glutes and brace the trunk.", "Keep the hips from sagging or piking.", "Breathe steadily for the planned time."],
  },
  "Hanging Knee Raise": {
    clipId: "hanging-knee-raises",
    demoName: "Hanging Knee Raises",
    muscles: [{ name: "Core", share: 1.0 }, { name: "Hip Flexors", share: 0.8 }, { name: "Forearms", share: 0.3 }],
    steps: ["Hang from a bar with shoulders active.", "Raise the knees toward the chest without swinging.", "Pause briefly at the top.", "Lower the legs with control."],
  },
  "Cable Crunch": {
    clipId: "kneeling-cable-crunch",
    demoName: "Kneeling Cable Crunch",
    muscles: [{ name: "Core", share: 1.0 }, { name: "Obliques", share: 0.3 }],
    steps: ["Kneel facing a high cable and hold the rope by the head.", "Crunch the ribs toward the hips, rounding the upper back.", "Keep the hips from sitting back.", "Return until the abs are lengthened."],
  },
  "Knee Push-Up": {
    clipId: "bodyweight-knee-push-ups",
    demoName: "Bodyweight Knee Push Ups",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Triceps", share: 0.8 }, { name: "Front Delts", share: 0.7 }, { name: "Core", share: 0.4 }],
    steps: ["Kneel down and place your hands a little wider than your shoulders.", "Make a straight line from your head to your knees.", "Lower your chest towards the floor, elbows about 45 degrees out.", "Press back up without letting the hips sag."],
  },
  "Incline Push-Up": {
    clipId: "incline-push-up",
    demoName: "Incline Push Up",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Triceps", share: 0.8 }, { name: "Front Delts", share: 0.7 }, { name: "Core", share: 0.4 }],
    steps: ["Put your hands on a sturdy bench, sofa or step that cannot slide.", "Walk your feet back until your body is straight.", "Lower your chest to the edge.", "Press back up. A higher surface makes it easier."],
  },
  "Wide Push-Up": {
    clipId: "wide-push-up",
    demoName: "Wide Push-Up",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.7 }, { name: "Triceps", share: 0.5 }, { name: "Core", share: 0.4 }],
    steps: ["Set up like a push-up with your hands wider than your shoulders.", "Keep a straight line from head to heels.", "Lower your chest between your hands.", "Press back up without locking hard at the top."],
  },
  "Single-Arm Dumbbell Row": {
    clipId: "dumbbell-single-arm-row",
    demoName: "Dumbbell Single Arm Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Lean forward with one hand on something sturdy and your back flat.", "Let the dumbbell hang under your shoulder.", "Pull your elbow back towards your hip.", "Lower it slowly, finish the set, then swap sides."],
  },
  "Superman": {
    clipId: "supermans",
    demoName: "Supermans",
    muscles: [{ name: "Lower Back", share: 1.0 }, { name: "Glutes", share: 0.8 }, { name: "Upper Back", share: 0.5 }, { name: "Hamstrings", share: 0.4 }, { name: "Rear Delts", share: 0.4 }],
    steps: ["Lie face down with your arms stretched out in front.", "Lift your arms, chest and legs a little off the floor.", "Hold for a second, looking at the floor.", "Lower slowly. Small and controlled is enough."],
  },
  "Goblet Squat": {
    clipId: "dumbbell-goblet-squat",
    demoName: "Dumbbell Goblet Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.85 }, { name: "Adductors", share: 0.5 }, { name: "Core", share: 0.35 }],
    steps: ["Hold one dumbbell upright against your chest.", "Stand with your feet about shoulder width apart.", "Sit down between your hips with your chest up.", "Push the floor away to stand."],
  },
  "Bodyweight Squat": {
    clipId: "bodyweight-squat",
    demoName: "Bodyweight Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.85 }, { name: "Adductors", share: 0.5 }, { name: "Hamstrings", share: 0.35 }],
    steps: ["Stand with your feet about shoulder width apart.", "Sit back and down, arms out in front for balance.", "Keep your heels down and your knees in line with your toes.", "Push through your feet to stand."],
  },
  "Reverse Lunge": {
    clipId: "bodyweight-reverse-lunge",
    demoName: "Bodyweight Reverse Lunge",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Hamstrings", share: 0.45 }, { name: "Adductors", share: 0.4 }, { name: "Calves", share: 0.3 }],
    steps: ["Stand tall with your feet hip width apart.", "Step one foot back and lower your back knee towards the floor.", "Keep most of your weight on the front foot.", "Push through the front foot to stand, then swap legs."],
  },
  "Dumbbell Stiff-Leg Deadlift": {
    clipId: "dumbbell-stiff-leg-deadlift",
    demoName: "Dumbbell Stiff Leg Deadlift",
    muscles: [{ name: "Hamstrings", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Lower Back", share: 0.65 }, { name: "Adductors", share: 0.4 }, { name: "Forearms", share: 0.35 }, { name: "Upper Back", share: 0.3 }],
    steps: ["Stand with the dumbbells in front of your thighs.", "Keep a soft bend in your knees and push your hips back.", "Lower the weights close to your legs until you feel your hamstrings stretch.", "Squeeze your glutes to stand, with your back flat all the way."],
  },
  "Glute Bridge": {
    clipId: "glute-bridge",
    demoName: "Glute Bridge",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.7 }, { name: "Quads", share: 0.3 }, { name: "Core", share: 0.3 }],
    steps: ["Lie on your back with your knees bent and feet flat.", "Squeeze your glutes and lift your hips.", "Stop when your body is straight from shoulders to knees.", "Lower slowly. Rest a dumbbell on your hips to make it harder."],
  },
  "Single-Leg Calf Raise": {
    clipId: "single-leg-standing-calf-raise",
    demoName: "Single-Leg Standing Calf Raise",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Stand on one foot and hold a wall for balance.", "Rise as high as you can onto the ball of your foot.", "Pause at the top.", "Lower slowly, finish the set, then swap legs."],
  },
  "Dumbbell Single-Leg Calf Raise": {
    clipId: "dumbbell-single-leg-calf-raise",
    demoName: "Dumbbell Single Leg Calf Raise",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Hold a dumbbell on one side and a wall with your other hand.", "Stand on one foot and rise as high as you can.", "Pause at the top.", "Lower slowly, finish the set, then swap legs."],
  },
  "Diamond Push-Up": {
    clipId: "diamond-push-ups",
    demoName: "Diamond Push Ups",
    muscles: [{ name: "Triceps", share: 1.0 }, { name: "Chest", share: 0.8 }, { name: "Front Delts", share: 0.6 }, { name: "Core", share: 0.4 }],
    steps: ["Set up like a push-up with your hands close together under your chest.", "Keep your elbows near your sides.", "Lower your chest to your hands.", "Press back up. Drop to your knees if you need to."],
  },
  "Dead Bug": {
    clipId: "dead-bug",
    demoName: "Dead Bug",
    muscles: [{ name: "Core", share: 1.0 }, { name: "Hip Flexors", share: 0.5 }, { name: "Front Delts", share: 0.2 }],
    steps: ["Lie on your back with your arms up and knees bent over your hips.", "Press your lower back into the floor.", "Lower one arm and the opposite leg slowly.", "Come back to the middle and swap sides."],
  },
  "Chest Press Machine": {
    clipId: "machine-chest-press",
    demoName: "Machine Chest Press",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.6 }, { name: "Triceps", share: 0.6 }],
    steps: ["Set the seat so the handles line up with the middle of your chest.", "Sit back with your shoulder blades against the pad.", "Push until your arms are almost straight.", "Come back slowly until you feel a stretch across your chest."],
  },
  "Incline Chest Press Machine": {
    clipId: "incline-machine-chest-press",
    demoName: "Incline Machine Chest Press",
    muscles: [{ name: "Chest", share: 0.9 }, { name: "Front Delts", share: 0.8 }, { name: "Triceps", share: 0.6 }],
    steps: ["Set the seat so the handles start level with your upper chest.", "Keep your back and head on the pad.", "Push up and forward until your arms are almost straight.", "Lower slowly without letting the weights touch down."],
  },
  "Decline Chest Press Machine": {
    clipId: "decline-machine-chest-press",
    demoName: "Decline Machine Chest Press",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Triceps", share: 0.7 }, { name: "Front Delts", share: 0.4 }],
    steps: ["Set the seat so the handles start level with your lower chest.", "Keep your back on the pad and your shoulders down.", "Push down and forward until your arms are almost straight.", "Come back slowly."],
  },
  "Chest Fly Machine (Pec Deck)": {
    clipId: "machine-pec-fly",
    demoName: "Machine Pec Fly",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.5 }],
    steps: ["Set the seat so your hands are level with your chest.", "Keep a soft bend in your elbows and your back on the pad.", "Bring the handles together in front of you and squeeze.", "Open slowly until your chest stretches, not your shoulders."],
  },
  "Smith Machine Bench Press": {
    clipId: "smith-machine-bench-press",
    demoName: "Smith Machine Bench Press",
    muscles: [{ name: "Chest", share: 1.0 }, { name: "Front Delts", share: 0.6 }, { name: "Triceps", share: 0.6 }],
    steps: ["Put the bench so the bar comes down to the middle of your chest.", "Turn the bar to unhook it.", "Lower it to your chest with your elbows about 45 degrees out.", "Press up, then turn the bar to hook it when you finish."],
  },
  "Smith Machine Incline Bench Press": {
    clipId: "smith-machine-incline-bench-press",
    demoName: "Smith Machine Incline Bench Press",
    muscles: [{ name: "Chest", share: 0.9 }, { name: "Front Delts", share: 0.8 }, { name: "Triceps", share: 0.6 }],
    steps: ["Set the bench to a low incline so the bar meets your upper chest.", "Turn the bar to unhook it.", "Lower it slowly to your upper chest.", "Press up until your arms are almost straight."],
  },
  "Pulldown Machine": {
    clipId: "machine-pulldown",
    demoName: "Machine Pulldown",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Upper Back", share: 0.7 }, { name: "Biceps", share: 0.6 }, { name: "Rear Delts", share: 0.4 }, { name: "Forearms", share: 0.4 }, { name: "Traps", share: 0.3 }],
    steps: ["Set the thigh pad so it holds you down.", "Hold the handles with your arms long and your chest up.", "Pull your elbows down towards your ribs.", "Let the handles rise slowly until your back stretches."],
  },
  "Close-Grip Lat Pulldown": {
    clipId: "neutral-grip-lat-pulldown",
    demoName: "Neutral-Grip Lat Pulldown",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Biceps", share: 0.7 }, { name: "Upper Back", share: 0.8 }, { name: "Forearms", share: 0.4 }],
    steps: ["Use the handle where your palms face each other.", "Sit tall with your thighs under the pad.", "Pull the handle to your upper chest, elbows close.", "Return slowly until your arms are long."],
  },
  "Straight-Arm Pulldown": {
    clipId: "straight-arm-lat-pulldown",
    demoName: "Straight-Arm Lat Pulldown",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Triceps", share: 0.4 }, { name: "Chest", share: 0.3 }, { name: "Rear Delts", share: 0.3 }, { name: "Core", share: 0.3 }],
    steps: ["Stand facing a high cable with a slight lean forward.", "Hold the bar with your arms almost straight.", "Sweep the bar down to your thighs using your back.", "Let it rise slowly to about head height."],
  },
  "Seated Row Machine": {
    clipId: "machine-neutral-row",
    demoName: "Machine Neutral Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Set the chest pad so you can just reach the handles.", "Keep your chest on the pad.", "Pull your elbows back and squeeze your shoulder blades.", "Reach forward slowly."],
  },
  "T-Bar Row Machine": {
    clipId: "machine-plate-loaded-t-bar-row",
    demoName: "Machine Plate Loaded T Bar Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Set your feet and hold the handles with a flat back.", "Pull the weight towards your lower chest.", "Squeeze your shoulder blades together.", "Lower until your arms are long, without rounding your back."],
  },
  "Iso-Lateral Row Machine": {
    clipId: "hammer-strength-iso-lateral-row",
    demoName: "Hammer Strength Iso-Lateral Row",
    muscles: [{ name: "Upper Back", share: 1.0 }, { name: "Lats", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }, { name: "Traps", share: 0.5 }, { name: "Lower Back", share: 0.4 }],
    steps: ["Set the seat so the handles are level with your lower chest.", "Keep your chest on the pad.", "Pull both handles back. Each arm moves on its own.", "Return slowly until your arms are long."],
  },
  "High Row Machine": {
    clipId: "hammer-strength-high-row",
    demoName: "Hammer Strength High Row",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Upper Back", share: 0.9 }, { name: "Rear Delts", share: 0.6 }, { name: "Biceps", share: 0.6 }],
    steps: ["Sit with your chest on the pad and reach up to the handles.", "Pull down and back towards your ribs.", "Keep your shoulders away from your ears.", "Let your arms go long again slowly."],
  },
  "Assisted Pull-Up Machine": {
    clipId: "machine-assisted-pull-up",
    demoName: "Machine Assisted Pull Up",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Upper Back", share: 0.8 }, { name: "Biceps", share: 0.7 }, { name: "Rear Delts", share: 0.4 }, { name: "Forearms", share: 0.5 }, { name: "Traps", share: 0.3 }],
    steps: ["Choose the help weight. More weight makes it easier.", "Kneel or stand on the pad and hold the bar.", "Pull until your chin is over the bar.", "Lower slowly until your arms are straight."],
  },
  "Lat Pullover Machine": {
    clipId: "machine-lat-pullover",
    demoName: "Machine Lat Pullover",
    muscles: [{ name: "Lats", share: 1.0 }, { name: "Chest", share: 0.4 }, { name: "Triceps", share: 0.3 }, { name: "Upper Back", share: 0.4 }],
    steps: ["Set the seat so your shoulders line up with the pivot.", "Put your arms on the pads or hold the bar above your head.", "Sweep down in front of you using your back.", "Return slowly until your back stretches."],
  },
  "Back Extension Machine": {
    clipId: "machine-back-extension",
    demoName: "Machine Back Extension",
    muscles: [{ name: "Lower Back", share: 1.0 }, { name: "Glutes", share: 0.6 }, { name: "Hamstrings", share: 0.4 }],
    steps: ["Sit with the pad across your upper back.", "Brace your stomach.", "Push back until your body is in a straight line.", "Come forward slowly."],
  },
  "45-Degree Back Extension": {
    clipId: "machine-45-degree-back-extension",
    demoName: "Machine 45 Degree Back Extension",
    muscles: [{ name: "Lower Back", share: 1.0 }, { name: "Glutes", share: 0.9 }, { name: "Hamstrings", share: 0.8 }],
    steps: ["Set the pad just below your hip bones and hook your feet.", "Lower your chest with a flat back.", "Lift until your body is straight, and no higher.", "Hold a plate to your chest to make it harder."],
  },
  "Shoulder Press Machine": {
    clipId: "selectorized-overhead-press-machine",
    demoName: "Selectorized Overhead Press Machine",
    muscles: [{ name: "Front Delts", share: 1.0 }, { name: "Side Delts", share: 0.7 }, { name: "Triceps", share: 0.7 }, { name: "Traps", share: 0.3 }],
    steps: ["Set the seat so the handles start level with your shoulders.", "Keep your back on the pad.", "Push up until your arms are almost straight.", "Lower slowly to shoulder height."],
  },
  "Lateral Raise Machine": {
    clipId: "machine-lateral-raise",
    demoName: "Machine Lateral Raise",
    muscles: [{ name: "Side Delts", share: 1.0 }, { name: "Front Delts", share: 0.3 }, { name: "Traps", share: 0.4 }],
    steps: ["Sit with your arms against the pads and your shoulders lined up with the pivots.", "Lift your arms out to shoulder height.", "Pause without shrugging.", "Lower slowly."],
  },
  "Rear Delt Machine (Reverse Pec Deck)": {
    clipId: "reverse-pec-deck",
    demoName: "Reverse Pec Deck",
    muscles: [{ name: "Rear Delts", share: 1.0 }, { name: "Upper Back", share: 0.7 }, { name: "Traps", share: 0.4 }],
    steps: ["Sit facing the pad with your chest against it.", "Hold the handles at shoulder height with soft elbows.", "Open your arms out and back.", "Return slowly without letting the weights drop."],
  },
  "Smith Machine Shoulder Press": {
    clipId: "smith-machine-seated-overhead-press",
    demoName: "Smith Machine Seated Overhead Press",
    muscles: [{ name: "Front Delts", share: 1.0 }, { name: "Side Delts", share: 0.7 }, { name: "Triceps", share: 0.7 }, { name: "Traps", share: 0.3 }],
    steps: ["Put an upright bench so the bar comes down just in front of your face.", "Turn the bar to unhook it.", "Lower it to about chin height.", "Press up until your arms are almost straight."],
  },
  "Cable Lateral Raise": {
    clipId: "leaning-cable-lateral-raise",
    demoName: "Leaning Cable Lateral Raise",
    muscles: [{ name: "Side Delts", share: 1.0 }, { name: "Front Delts", share: 0.4 }, { name: "Traps", share: 0.4 }],
    steps: ["Set the cable low and stand side on to it.", "Hold the post and lean away a little.", "Lift your arm out to shoulder height.", "Lower slowly, finish the set, then swap sides."],
  },
  "Preacher Curl Machine": {
    clipId: "machine-preacher-curl",
    demoName: "Machine Preacher Curl",
    muscles: [{ name: "Biceps", share: 1.0 }, { name: "Forearms", share: 0.5 }],
    steps: ["Set the seat so your upper arms lie flat on the pad.", "Line your elbows up with the pivot.", "Curl the handles up without lifting your elbows.", "Lower slowly until your arms are almost straight."],
  },
  "Cable Curl": {
    clipId: "cable-bar-curl",
    demoName: "Cable Bar Curl",
    muscles: [{ name: "Biceps", share: 1.0 }, { name: "Forearms", share: 0.5 }],
    steps: ["Set the cable low and hold the bar with your palms up.", "Keep your elbows by your sides.", "Curl the bar up without leaning back.", "Lower slowly."],
  },
  "Tricep Extension Machine": {
    clipId: "machine-tricep-extension",
    demoName: "Machine Tricep Extension",
    muscles: [{ name: "Triceps", share: 1.0 }],
    steps: ["Set the seat so your upper arms rest on the pad.", "Line your elbows up with the pivot.", "Push until your arms are straight.", "Bend slowly back to the start."],
  },
  "Dip Machine": {
    clipId: "machine-dips",
    demoName: "Machine Dips",
    muscles: [{ name: "Triceps", share: 1.0 }, { name: "Chest", share: 0.7 }, { name: "Front Delts", share: 0.5 }],
    steps: ["Sit with your back on the pad and hold the handles.", "Keep your shoulders down.", "Push the handles down until your arms are straight.", "Let them rise slowly until your elbows are at about 90 degrees."],
  },
  "Rope Pushdown": {
    clipId: "cable-rope-pushdown",
    demoName: "Cable Rope Pushdown",
    muscles: [{ name: "Triceps", share: 1.0 }, { name: "Forearms", share: 0.25 }],
    steps: ["Put a rope on a high cable and pin your elbows to your sides.", "Push down and pull the ends of the rope apart.", "Squeeze with your arms straight.", "Return slowly until your forearms are level."],
  },
  "Hack Squat Machine": {
    clipId: "machine-hack-squat",
    demoName: "Machine Hack Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.75 }, { name: "Adductors", share: 0.35 }],
    steps: ["Stand with your shoulders under the pads and your back flat.", "Release the safety handles.", "Bend your knees until your thighs are about level with the plate.", "Push through your whole foot. Do not snap your knees straight."],
  },
  "Smith Machine Squat": {
    clipId: "smith-machine-squat",
    demoName: "Smith Machine Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.85 }, { name: "Adductors", share: 0.4 }, { name: "Hamstrings", share: 0.3 }],
    steps: ["Set the bar across your upper back and step your feet slightly forward.", "Turn the bar to unhook it.", "Sit down until your thighs are about level with the floor.", "Push up through your whole foot."],
  },
  "Pendulum Squat": {
    clipId: "pendulum-squat-v-squat",
    demoName: "Pendulum Squat / V-Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.75 }, { name: "Adductors", share: 0.35 }],
    steps: ["Put your shoulders under the pads and your back flat.", "Release the safety.", "Sink down slowly as the machine swings.", "Push up through your whole foot."],
  },
  "Belt Squat": {
    clipId: "belt-squat",
    demoName: "Belt Squat",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.8 }, { name: "Adductors", share: 0.5 }, { name: "Hamstrings", share: 0.3 }],
    steps: ["Put the belt around your hips and clip it to the machine.", "Stand with your feet about shoulder width apart.", "Squat down with your chest up.", "Push the floor away to stand."],
  },
  "Single-Leg Press": {
    clipId: "machine-45-degree-single-leg-press",
    demoName: "Machine 45 Degree Single Leg Press",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.8 }, { name: "Adductors", share: 0.4 }, { name: "Hamstrings", share: 0.35 }],
    steps: ["Put one foot in the middle of the platform.", "Keep your hips and back flat on the pad.", "Lower until your knee is at about 90 degrees.", "Push back up, finish the set, then swap legs."],
  },
  "Seated Leg Press": {
    clipId: "machine-horizontal-leg-press",
    demoName: "Machine Horizontal Leg Press",
    muscles: [{ name: "Quads", share: 1.0 }, { name: "Glutes", share: 0.75 }, { name: "Adductors", share: 0.4 }, { name: "Hamstrings", share: 0.3 }],
    steps: ["Set the seat so your knees start at about 90 degrees.", "Put your feet flat, about shoulder width apart.", "Push until your legs are almost straight.", "Come back slowly."],
  },
  "Seated Leg Curl": {
    clipId: "seated-leg-curl",
    demoName: "Seated Leg Curl",
    muscles: [{ name: "Hamstrings", share: 1.0 }, { name: "Calves", share: 0.3 }],
    steps: ["Line your knees up with the pivot and lower the thigh pad.", "Rest the other pad just above your heels.", "Pull your heels down and back.", "Let them rise slowly."],
  },
  "Hip Thrust Machine": {
    clipId: "machine-hip-thrust",
    demoName: "Machine Hip Thrust",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.7 }, { name: "Quads", share: 0.3 }, { name: "Core", share: 0.3 }],
    steps: ["Sit with the pad or belt across your hips.", "Plant your feet about shoulder width apart.", "Push your hips up until your body is level.", "Squeeze, then lower slowly."],
  },
  "Glute Kickback Machine": {
    clipId: "glute-kickback-machine",
    demoName: "Glute Kickback Machine",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.6 }],
    steps: ["Put one foot on the plate and hold the handles.", "Brace your stomach.", "Push your foot back until your leg is almost straight.", "Return slowly, finish the set, then swap legs."],
  },
  "Cable Kickback": {
    clipId: "cable-kickback",
    demoName: "Cable Kickback",
    muscles: [{ name: "Glutes", share: 1.0 }, { name: "Hamstrings", share: 0.6 }],
    steps: ["Clip a cuff around your ankle on a low cable.", "Hold the post and lean forward a little.", "Push your leg straight back without arching your back.", "Return slowly, finish the set, then swap legs."],
  },
  "Hip Abduction Machine": {
    clipId: "machine-hip-abduction",
    demoName: "Machine Hip Abduction",
    muscles: [{ name: "Abductors", share: 1.0 }, { name: "Glutes", share: 0.8 }],
    steps: ["Sit with the pads on the outside of your knees.", "Keep your back on the seat.", "Push your knees apart as far as is comfortable.", "Close slowly."],
  },
  "Hip Adduction Machine": {
    clipId: "machine-hip-adduction",
    demoName: "Machine Hip Adduction",
    muscles: [{ name: "Adductors", share: 1.0 }],
    steps: ["Sit with the pads on the inside of your knees.", "Start with your legs as wide as is comfortable.", "Squeeze your knees together.", "Open slowly."],
  },
  "Calf Press": {
    clipId: "calf-press",
    demoName: "Calf Press",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Sit in the leg press with the balls of your feet on the bottom edge.", "Keep your legs almost straight.", "Push the platform away with your toes.", "Let your heels come back slowly for a stretch."],
  },
  "Smith Machine Calf Raise": {
    clipId: "smith-machine-calf-raise",
    demoName: "Smith Machine Calf Raise",
    muscles: [{ name: "Calves", share: 1.0 }],
    steps: ["Stand under the bar with the balls of your feet on a step.", "Turn the bar to unhook it.", "Rise as high as you can on your toes.", "Lower your heels slowly below the step."],
  },
  "Ab Crunch Machine": {
    clipId: "machine-crunch",
    demoName: "Machine Crunch",
    muscles: [{ name: "Core", share: 1.0 }, { name: "Obliques", share: 0.3 }],
    steps: ["Sit with the pads or handles by your shoulders.", "Curl your ribs towards your hips.", "Use your stomach, not your arms.", "Come back up slowly."],
  },
  "Torso Rotation Machine": {
    clipId: "selectorized-torso-rotation-machine",
    demoName: "Selectorized Torso Rotation Machine",
    muscles: [{ name: "Obliques", share: 1.0 }, { name: "Core", share: 0.7 }],
    steps: ["Set the seat and lock your hips in place.", "Sit tall with your chest against the pad.", "Turn to one side using your waist.", "Return slowly, finish the set, then change sides."],
  },
};

export function normalizeExerciseName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

const DEMOS_BY_NORMALIZED_NAME = new Map(
  Object.entries(DEMOS).map(([name, demo]) => [normalizeExerciseName(name), demo]),
);

export function demoForExercise(name: string): ExerciseDemoInfo | null {
  return DEMOS[name] ?? DEMOS_BY_NORMALIZED_NAME.get(normalizeExerciseName(name)) ?? null;
}

export function mappedDemoCount(): number {
  return Object.keys(DEMOS).length;
}

export function mappedClipIds(): string[] {
  return [...new Set(Object.values(DEMOS).map((demo) => demo.clipId))];
}

/** One entry per clip, for the still renderer. */
export function mappedDemos(): ExerciseDemoInfo[] {
  return [
    ...new Map(Object.values(DEMOS).map((demo) => [demo.clipId, demo])).values(),
  ];
}

export function demoPosterUrl(clipId: string, sex: FigureSex): string {
  return `/exercise-demos/v2/${sex}/${clipId}.jpg`;
}

export function isNoDemoExercise(name: string): boolean {
  const normalized = normalizeExerciseName(name);
  return NO_DEMO_EXERCISES.some(
    (item) => normalizeExerciseName(item) === normalized,
  );
}

