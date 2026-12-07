# Scribble: build prompts for Cursor

Paste one prompt at a time into Cursor. Each one names its steps; Cursor commits to `dev` after every step (see `.cursorrules`). Don't start the next prompt until the "Done when" checks pass.

---

## Prompt 0: Set up the repo and branches

> Read CONTEXT.md and .cursorrules. Set up the repository exactly as the "Git workflow > Setup" section says: scaffold Next.js (App Router, TypeScript strict, Tailwind, ESLint, `src/` dir) on `main`, add README, .gitignore (including `.env*` except `.env.example`), `.env.example` with the variable names from CONTEXT.md section 4, CONTEXT.md and .cursorrules. Commit `chore: initial scaffold`, tag `v0.0.0`, create and switch to `dev`, push both. From now on, work only on `dev`.

Done when: `main` has one commit tagged `v0.0.0`, you're on `dev`, and `npm run build` passes.

---

## Phase 0: Foundation

### M1: PWA shell, theme and deploy

> Work on `dev`. Milestone M1 from CONTEXT.md. Steps, committing after each:
> 1. Add the design tokens from section 10 to Tailwind config and load Caveat, Archivo Black and IBM Plex Mono with `next/font/google`.
> 2. Add the paper grid background and base styles.
> 3. Build the app shell: bottom nav (Today, Food, Train, Me) with empty placeholder pages, using the reference designs.
> 4. Add the web app manifest (name "Scribble", short_name "Scribble", theme colour `#C8402B`, background `#F3EEE3`, display standalone).
> 5. Generate icons (192, 512, maskable 512, apple-touch-icon) from `public/icon.svg` and wire them into the manifest and metadata.
> 6. Add Serwist with app-shell precaching only (no API caching yet).
> 7. Make the final M1 commit.

Done when: the Vercel preview from `dev` installs to the home screen on Android and iPhone with the Scribble icon, and works offline as an empty shell.

### M2: Auth and invites

> Work on `dev`. Milestone M2. Steps, committing after each:
> 1. Add Supabase clients (`client.ts`, `server.ts`, `admin.ts`) with `@supabase/ssr`.
> 2. Migration: `profiles` and `invites` tables with RLS, plus a trigger that creates a profile on sign-up.
> 3. Invite flow: `/invite/[code]` checks the code in a server action, then sends the magic link. `/login` for existing users. Unknown emails without a valid invite are rejected.
> 4. Middleware protecting `(app)` routes.
> 5. A small script or admin action to create invite codes.
> 6. Write `docs/SETUP.md` explaining the manual Supabase steps: disable open sign-ups, configure Resend as custom SMTP, set the site URL and redirect URLs for production and preview.

Done when: a friend can join with an invite link on the preview deploy, and a random email can't sign up.

### M3: Full schema and RLS

> Work on `dev`. Milestone M3. Create one migration per table group (food, workouts, body/steps, config/analytics), each with RLS in the same file, following CONTEXT.md section 6 exactly. Commit after each migration. Then add the RLS test (user B can't read user A's `food_logs`) and commit. Then generate TypeScript types from the schema and commit.

Done when: migrations apply cleanly to a fresh project and the RLS test passes.

### M4: Food data import and Nigerian seed

> Work on `dev`. Milestone M4. Steps, committing after each:
> 1. `scripts/import-cofid.ts`: read the CoFID Excel (path passed as an argument), map to `foods` (region UK, source cofid, confidence lab), upsert by source_ref.
> 2. `scripts/import-wafct.ts`: same for WAFCT 2019 (region NG, source wafct).
> 3. `supabase/seed/nigerian-foods.ts`: the top Nigerian foods and snacks with aliases (jollof, fried rice, ofada, egusi, efo riro, okra, ogbono, eba, amala, semo, pounded yam/iyan, beans, moi moi, akara, dodo, yam, suya, puff-puff, chin chin, meat pie, plantain chips, garri, Indomie).
> 4. Core recipes (egusi, jollof, fried rice, efo riro, stew) as `is_recipe` foods with `recipe_ingredients`, explicit oil, and cooked yield.
> 5. Default `food_portions` per food (wrap, ball, cooking spoon, piece...), all `calibrated = false`.
> 6. Enable `pg_trgm` and add the trigram indexes.
> Do not invent nutrient values: every number must come from WAFCT, CoFID or a recipe computed from them. Leave a TODO where data is missing.

Done when: searching "iyan", "egusi" and "baked beans" in SQL returns sensible rows with sources.

**Phase 0 complete → ask Enesi before merging `dev` into `main` (tag v0.1.0).**

---

## Phase 1: Food MVP

### M5: Onboarding and targets

> Work on `dev`. Milestone M5, following CONTEXT.md section 9 and the maths in section 8. Steps, committing after each: maths functions in `src/lib/nutrition/` with unit tests → onboarding screens one by one → results screen with editable targets and the safety floor → home screen order based on `use_for`.

Done when: a new user finishes onboarding in under two minutes and sees targets that match the formulas.

### M6: Search, manual entry and daily log

> Work on `dev`. Milestone M6. Steps, committing after each: local search over `foods` (name + aliases, trigram, recents ranked first) → manual food entry form (saves a private food) → add-to-meal flow with grams or portion → daily diary by meal with totals and confidence badges → edit and delete entries. All logs copy macros at log time.

Done when: you can log a full day by search and manual entry, and totals add up.

### M7: Portions, recipes, oil and combos

> Work on `dev`. Milestone M7. Steps, committing after each: portion picker with "calibrate" (weigh once, saves your grams) → recipe builder (ingredients, oil, yield) → light/normal/heavy oil variants → saved combos that expand into separate lines → "same as yesterday's lunch".

Done when: logging "egusi + eba + goat meat" takes under 10 seconds once saved as a combo.

### M8: Barcode scanning

> Work on `dev`. Milestone M8. Steps, committing after each: camera scanner (BarcodeDetector, zxing fallback) → local lookup by barcode → Open Food Facts client call with the User-Agent from CONTEXT.md → `/api/foods/ingest` with zod validation and the 15% macro sanity check → manual label form pre-filled with the barcode on a miss → OFF attribution on the About screen.

Done when: scanning a UK supermarket product logs it, and scanning it again doesn't call OFF.

### M9: Recents, favourites and USDA

> Work on `dev`. Milestone M9. Steps, committing after each: recents query → favourites → `/api/foods/usda` server route with caching into `foods` → "search online" button shown only after local search has no good match.

Done when: daily logging needs almost no typing.

**Phase 1 complete → ask Enesi before merging (tag v0.2.0).**

---

## Phase 2: Workouts

- **M10:** Seed the exercise library and Enesi's PPL routines; custom exercises. Commit per step.
- **M11:** Workout logger: start empty or from a routine; the whole session lives in Dexie; "last time" numbers inline; rest timer stored as an end timestamp; finish computes volume and estimated burn. The set table is never rotated. Commit per step.
- **M12:** History list and charts per exercise (estimated 1RM, top set, volume). Commit per step.

**Phase 2 complete → ask before merging (tag v0.3.0).**

## Phase 3: Daily view

- **M13:** Body measurements log and charts (weight uses a 7-day average).
- **M14:** Manual steps and burn estimates (CONTEXT.md section 8).
- **M15:** Dashboard: calories left, in vs out (no double counting), macro bars, training-day macros, post-workout protein nudge.
- **M16:** Voice logging: Web Speech API → rule-based parser (split on "and"/commas, read quantities and portion words, match foods and aliases) → confirm screen → corrections saved as aliases. Hide the mic button where the API isn't available.

**Phase 3 complete → ask before merging (tag v0.4.0).**

## Phase 4: Hardening

- **M17:** Dexie outbox sync (upserts by client UUID, pull by `updated_at`, last write wins), install prompt on Android, install hint on iPhone.
- **M18:** `/api/cron/daily` (protected by `CRON_SECRET`): keep-alive query plus metrics rollup into `daily_metrics`; GitHub Actions weekly `pg_dump` backup; `/admin` dashboard (totals only); About page with attributions.

**Phase 4 complete → ask before merging (tag v1.0.0).**

## Phase 5: Optional, only when Enesi asks

M19 adaptive TDEE · M20 friends' streaks · M21 billing behind the switch (stays off) · M22 Gemini meal estimate behind a flag.
