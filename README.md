# Scribble

**Eat. Lift. Scribble.**

A free, installable fitness PWA for food and macro logging (with strong Nigerian + UK food data) and strength training. Built for Enesi, his gym community, and friends.

## Stack

- Next.js (App Router) + TypeScript (strict) + Tailwind CSS
- Supabase (Auth, Postgres, RLS)
- Dexie (local-first IndexedDB)
- Vercel Hobby hosting

## Getting started

```bash
npm install
cp .env.example .env.local
# fill in values from CONTEXT.md section 4
npm run dev
```

## Branches

- `main` — production (Vercel production)
- `dev` — day-to-day work (Vercel preview)

See `CONTEXT.md` for the full product spec and `BUILD_PROMPTS.md` for milestone prompts.

## Credits

3D exercise demos and the Train muscle map use Talk to Fit 3D exercises by
Mustafa Cihat Aykaş (MIT). Details are in `CREDITS.md`.
