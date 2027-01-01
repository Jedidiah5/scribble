# Scribble: Project Context

> Read this file before every task. It is the single source of truth for what Scribble is, how it is built, and the rules we follow. If a request conflicts with this file, stop and ask Enesi.

## 1. What Scribble is

Scribble is a free, installable fitness PWA for Enesi (the main user), his gym community and friends. It combines:

- **Food and macro logging** (like MyFitnessPal), with unusually accurate data for **Nigerian dishes, foods and snacks**, plus UK foods.
- **Strength training logging** (like Hevy): sets, reps, weight, rest timer, routines, progress.
- A **daily dashboard** that ties food and training together.

Tagline: **Eat. Lift. Scribble.**

Scale today: about 5 to 20 users. Built so it can grow to thousands without a rewrite.

## 2. Hard constraints

- **£0 a month.** Free tiers only: Vercel Hobby, Supabase Free, Resend Free. No paid APIs.
- **Web only.** Installable PWA, mobile-first. No native apps, no app stores.
- **Secrets never in client code or the repo.** Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_OFF_CONTACT` reach the browser.
- **RLS on every table** from the first migration.
- **Local-first logging.** Every write goes to IndexedDB first, then syncs. Logging must work with no signal.
- **No images stored** in the database (500 MB limit).

## 3. Tech stack

| Area | Choice |
| --- | --- |
| App | Next.js (App Router) + TypeScript (strict) + Tailwind CSS |
| PWA | Serwist (`@serwist/next`) for the service worker; web app manifest |
| Local store | Dexie (IndexedDB): outbox, active workout, food cache |
| Backend | Supabase: Postgres, Auth (email + password, Google), RLS. Use `@supabase/ssr`. Local Mode works on-device when the server is missing. |
| Validation | zod for every API input and every external API response |
| Barcode | `BarcodeDetector` where supported, `zxing-wasm` fallback (required on iPhone, reads any angle) |
| Charts | Recharts |
| 3D | `three` (direct, no React wrapper) for the Train muscle map and exercise demos only. The mascot is a plain canvas (`lib/mascot`) |
| Hosting | Vercel Hobby. `main` = production, `dev` = preview |
| Email | Resend as custom SMTP inside Supabase Auth settings (not app code) |
| Cron | One daily Vercel cron: keep Supabase awake |

Use the latest stable versions. Do not add other dependencies without saying why in the commit message.

## 4. Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_OFF_CONTACT=            # email used in the Open Food Facts User-Agent
SUPABASE_SERVICE_ROLE_KEY=          # server only
USDA_API_KEY=                       # server only (free data.gov key)
CRON_SECRET=                        # server only, checked by /api/cron/*
```

Keep a `.env.example` with these names and no values. `.env*` (except `.env.example`) is in `.gitignore`.

## 5. Suggested folder structure

```
src/
  app/
    (auth)/login, (auth)/signup, (auth)/forgot-password, (auth)/reset-password
    (app)/today, (app)/food, (app)/train, (app)/me
    onboarding/
    admin/                      # is_admin only, server-checked
    api/foods/ingest, api/foods/usda, api/cron/daily
  components/                   # UI, grouped by feature
  lib/
    supabase/ (client.ts, server.ts, admin.ts)
    db/ (dexie.ts, sync.ts)
    nutrition/ (bmr.ts, targets.ts, burn.ts, onerm.ts)
    food/ (search.ts, off.ts, parse-voice.ts, match-voice.ts, everyday-foods.ts)
    flags.ts                    # hasPro(), app_config
  styles/
supabase/
  migrations/
  seed/
scripts/
  import-wafct.ts
  import-cofid.ts
public/
  icon.svg, manifest icons
```

## 6. Data model

All tables: `id uuid primary key` (generated **on the client** for anything the user creates, so offline sync is safe), `created_at`, `updated_at`, `deleted_at` (soft delete). Personal tables have `user_id uuid references auth.users`.

| Table | Key columns |
| --- | --- |
| `profiles` | id (= auth uid), display_name, sex, birth_date, height_cm, units, activity_level, goal (lose/maintain/build/recomp), goal_weight_kg, pace_kg_week, training_days, experience, use_for (food/gym/both), target_mode (fixed/dynamic), eat_back_pct, kcal_target, protein_g, carbs_g, fat_g, is_admin |
| `invites` | code, created_by, used_by, expires_at |
| `foods` | name, brand, barcode (unique), aliases text[], region (NG/UK/US/OTHER), source (wafct/cofid/off/usda/user/recipe), source_ref, kcal/protein/carbs/fat/fibre per 100 g, confidence (lab/recipe/label/estimate), owner_id (null = shared), is_recipe, cooked_yield_g |
| `food_portions` | food_id, owner_id, unit_name, grams, calibrated |
| `recipe_ingredients` | recipe_food_id, ingredient_food_id, grams |
| `favourites` | user_id, food_id |
| `food_logs` | user_id, date, meal (breakfast/lunch/dinner/snack), food_id, grams, portion_label, kcal, protein, carbs, fat (**copied at log time**) |
| `exercises` | name, muscle_group, equipment, type (weight_reps/bodyweight/duration), owner_id |
| `routines`, `routine_exercises` | name; exercise_id, position, target_sets, target_reps, rest_s |
| `workouts` | user_id, routine_id, started_at, ended_at, notes, est_kcal |
| `workout_sets` | workout_id, exercise_id, set_index, weight_kg, reps, rpe, is_warmup, completed_at |
| `body_measurements` | user_id, date, kind (weight/waist/chest/arm/body_fat), value |
| `daily_steps` | user_id, date (unique with user_id), steps, source |
| `friendships` | user_id, friend_id, status (later) |
| `app_config` | monetisation_enabled (**false**), pro_features, prices, trial_days |
| `subscriptions`, `entitlements` | billing (built later, switched off) |
| `events`, `daily_metrics` | analytics events; admin totals are computed live from source tables |

Indexes: `food_logs (user_id, date)`, `workout_sets (workout_id)`, unique `foods (barcode)`, trigram (`pg_trgm`) on `foods.name` and `foods.aliases`.

**RLS rules**

- Personal tables: `user_id = auth.uid()` for select/insert/update/delete.
- `foods`, `exercises`, `food_portions`: signed-in users read rows where `owner_id is null` or `owner_id = auth.uid()`; they write only their own rows. Shared rows are written only by server routes and scripts using the service role key.
- Admin metrics come from security-definer Postgres functions that return totals only. Nobody, including admins, reads another user's diary.
- Include an automated test: sign in as user B, try to read user A's `food_logs`, expect zero rows.

## 7. Food data strategy (the core of the product)

Our own `foods` table is the primary source. External APIs only fill gaps.

1. **Nigerian base:** FAO/INFOODS West African Food Composition Table 2019 (Excel), imported by `scripts/import-wafct.ts`, region NG, confidence `lab`.
2. **UK base:** McCance and Widdowson's CoFID (gov.uk Excel), imported by `scripts/import-cofid.ts`, region UK, confidence `lab`.
3. **Packaged foods:** Open Food Facts, by barcode, **called from the client** with `User-Agent: Scribble/0.1 (<NEXT_PUBLIC_OFF_CONTACT>)`. Limits: 100 product reads/min and 10 searches/min per IP. Never use OFF for type-ahead search.
4. **Generic gaps:** USDA FoodData Central, server route only, behind a "search online" button.
5. **User foods and recipes:** private by default.

Every external result is cached in `foods` after the first hit.

**Accuracy rules for Nigerian dishes**

- Dishes are **recipes** built from ingredients, with a cooked yield weight; per-100 g values are computed.
- **Oil is an explicit, adjustable ingredient** with a light/normal/heavy toggle. This is the biggest accuracy lever.
- Proteins are logged as separate lines (jollof, then drumstick, then dodo), or as a saved combo that expands into lines.
- **Local portion units** in `food_portions`: wrap, ball, cooking spoon, serving spoon, piece, cup, derica. Users calibrate by weighing once; uncalibrated defaults are labelled.
- **Aliases** for search: iyan = pounded yam, dodo = fried plantain, moi moi / moin moin, etc.
- Show a **confidence badge** on every food: LAB, RECIPE, LABEL, EST.
- Server-side sanity check before saving shared foods: kcal must be within 15% of 4×protein + 4×carbs + 9×fat.
- Credit Open Food Facts (ODbL) and the FAO table on an About screen.

## 8. Calorie maths

- BMR (Mifflin-St Jeor): `10W + 6.25H − 5A + s`, where s = +5 (male) or −161 (female). W kg, H cm, A years.
- Targets: BMR × activity multiplier = TDEE, minus or plus the deficit or surplus from goal and pace.
- **Never double count.** Two target modes:
  - **Fixed (default):** training is already in the target. Workouts show "burned" but do not change the allowance.
  - **Dynamic:** baseline BMR × 1.2, and workouts plus steps add earned calories at `eat_back_pct` (default 50%).
- Steps kcal ≈ 0.5 × W × km, where km = steps × (height × 0.415) / 1000.
- Workout kcal ≈ (MET − 1) × W × hours; MET about 5 for strength sessions.
- Estimated 1RM (Epley): `w × (1 + r/30)`.
- Macro defaults: protein 1.6–2.2 g/kg, fat at least 0.6 g/kg, carbs the rest. All editable.
- Safety floor: never suggest below about 1,500 kcal (men) or 1,200 kcal (women); cap loss pace at 1% of bodyweight per week; warn on manual overrides below the floor.
- Label every "calories out" figure as an estimate.

## 9. Onboarding

Three short screens, with sensible defaults:

1. Name, kg/lb, goal, and weekly pace when the goal is not maintain
2. Sex, date of birth, height, current weight, daily activity
3. Daily targets preview, showing maintenance (TDEE) and the daily target, each editable, then confirm

Defaults: metric, both food and gym, moderate activity, 3 training days, fixed targets, steady pace. Tabs stay in the fixed order Today, Food, Train, Me.

## 10. Design system (white and black)

Apple-style monochrome. **Glass is a layer, not a texture:** content sits on plain white cards, and only things that float above content are glass.

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#F5F5F7` | Page background |
| `card` | `#FFFFFF` | Cards, and controls that sit on the page |
| `fill` | `#F0F0F3` | Controls and insets that sit on a card |
| `ink` | `#0B0B0C` | Text, primary buttons, selected choices |
| `muted` | `#66666B` | Secondary text |
| `line` | `#E4E4E9` | Dividers inside cards |
| `tomato` | `#D70015` | Destructive actions, errors, over target |
| `MUSCLE_COLOR` | `#FF5A0A` | Working muscles in exercise pictures and the 3D demo, and the tapped muscle on the muscle map. Nothing else |

Classes (in `globals.css`):

- `.surface` is a content card. Never blur it, never add a border or shadow.
- `.btn-quiet`, `.field`, `.surface-inset` are white on the page and grey on a card automatically.
- `.liquid` is the glass. Use it only for the tab bar, rest timer, install hint and sheets. It sets `position: relative`, so put `fixed` on a wrapper.
- Selected choice = `bg-ink text-card`. Two to five short options = `<Segmented>`.

Motion:

- Springs come from `--spring` (small overshoot) and `--spring-soft` (no visible overshoot). Do not add new cubic-beziers.
- `.stagger` for a page's first paint, `.push-in` for drilling in, `.rise` for new items, `.pop` for confirmations. Use one per element.
- Numbers that change use `<CountUp>`. Meters and the ring animate by CSS.
- Press feedback is global: 0.955 scale, fast down, springy up.
- Everything must respect `prefers-reduced-motion` and `prefers-reduced-transparency`.

Tab bar (`TabBar.tsx`, `lib/ui/droplet.ts`): the droplet is a real lens, a clipped second copy of the row scaled around its centre, so it works on iPhone. It can be tapped or dragged. True edge refraction (`Refraction.tsx`) is Chromium only, because Safari does not support SVG filters in `backdrop-filter`.

Mascot (`BlobMascot`, `lib/mascot`): Scribble, a ball of black scribbled ink with two hand-drawn round white eyes. No mouth, no cheeks, no colour. Calm: it stares, glances and blinks. Sleepy when nothing is logged, sparks for eyes when a goal is hit. A tap redraws it as a star, heart, dumbbell or flame. People call him Scribby. On Today he speaks in an ink bubble (`lib/mascot/remarks.ts`, `SpeechBubble`): the fact first, then the joke, and the number he means lights up. He starts at most once per visit and never repeats a topic in a day. Tone is Sweet, Cheeky (default), Savage or Quiet, set on Me and kept on the phone. He never jokes about weight, bodies or not eating, and is kind on every tone when someone goes over. On Train he plans the week (`lib/train/plan.ts`): fixed rules, no AI. Each workout is saved as a routine; which day it is on is kept on the phone (`plan-store.ts`). From two days a week up, every part is trained at least twice, and the tests check every combination.

Use and goal: onboarding asks "Just food" or "Food and gym" (`profiles.use_for`, editable on Me). `showsTraining` hides the Train tab, workouts and recomp for food only. The `build` goal is shown as "Gain weight": the target is a line to reach, so nothing turns red past it, and Today shows `GainCard`.

Home Screen steps (`InstallPrompt`, `lib/pwa/install-guide.ts`): a centred card on Today for phones using the website, with steps per browser. Closing it waits a week, three times at most. Also on Me.

Streak (`StreakCard`, `lib/today/streak.ts`): days in a row with at least one food, worked out from the diary, never stored. Today does not break it until the day ends. Logging a missed day brings it straight back.

Muscle map: still until tapped. A tap turns the muscle orange, leans the camera in a little and circles slowly around it. No bounce. Reduced motion keeps the zoom and drops the circling.

Exercise pictures: lists and the logger show a still (`ExerciseDemoThumb`), never a 3D canvas. The 3D demo loads only on the exercise's own screen, over the same still. Redraw the stills with `scripts/render-exercise-stills.mjs`, and bump the `v2` folder in `demoPosterUrl` when they change, because phones keep them for a year.

Rules:

- One title per screen. No small caps label above it repeating the tab name.
- Never use acid green anywhere.
- Fonts: the system stack (SF Pro on Apple devices). Tabular numerals for calories, macros and weights.
- Touch targets at least 44 px. Text contrast at least 4.5:1. Inputs at 16 px so iPhone does not zoom.
- Three.js canvases live on `/train` only. Lazy-load them with `ssr: false`, cap pixel ratio at 2, pause when hidden or off-screen, dispose on unmount, and keep a static SVG fallback when WebGL is missing. Reduced motion turns off auto-rotation and keeps drag/tap.

## 11. Brand

- Name: **Scribble**, set in the system sans wordmark beside the mascot ball.
- App icon: the mascot as a black scribbled ball with two white eyes, on pure white `#FFFFFF`. `npx tsx scripts/build-icons.ts` draws `public/icon.svg` and every PNG size from the mascot shape.

## 12. Git workflow (mandatory)

See `.cursorrules` for the full rules. Summary:

- `main` = production. `dev` = all day-to-day work.
- **Commit to `dev` after every step**, not just every milestone, so any change can be rolled back.
- Merge `dev` into `main` only at the end of a phase, only when Enesi says so, and tag it.

## 13. Milestones

Phase 0, Foundation: M1 scaffold + PWA + deploy · M2 Supabase auth + invites + Resend SMTP · M3 full schema + RLS + RLS test · M4 WAFCT and CoFID import + Nigerian seed (foods, aliases, recipes, portions)

Phase 1, Food MVP: M5 onboarding + targets · M6 local search + manual entry + daily log by meal · M7 portions, recipe builder, oil variants, combos · M8 barcode via Open Food Facts · M9 recents, favourites, USDA search

Phase 2, Workouts: M10 exercise library + PPL routines · M11 workout logger (local persistence, previous numbers, rest timer) · M12 history + charts (est. 1RM, top set, volume)

Phase 3, Daily view: M13 body measurements · M14 steps + burn estimates · M15 dashboard (in vs out, macros, training-day macros) · M16 voice logging (Web Speech API + rule parser + confirm screen)

Phase 4, Hardening: M17 offline outbox sync + install prompts + iPhone install hint · M18 daily cron (keep-alive + metrics rollup), weekly backup workflow, admin dashboard, About page

Phase 5, Optional: M19 adaptive TDEE · M20 friends' streaks · M21 billing behind the switch (off) · M22 Gemini meal estimate behind a flag

Full architecture document: https://claude.ai/artifact/9ic5WGj5HyoRRU6cW8FCXL

## 14. Out of scope (do not build unless asked)

Native apps, Apple Health / Google Fit sync, image uploads, social feeds, ads, any paid service, AI features before M22.

## Security rules

- `profiles` writes are limited by column. Nobody can set `is_admin` from the app. A new profile column needs its own `grant update`.
- A row in `foods` or `exercises` with no `owner_id` is shown to everyone. Routes that use the service role must filter on `owner_id`, and never save what a person typed as a shared row.
- Shared products are looked up again on the server. The request only names the barcode.
- New outside addresses must be added to `lib/security/headers.ts`, or the browser blocks them.
- Errors sent to the browser never include database messages.
