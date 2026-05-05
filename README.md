# CricSplit

Mobile-first PWA for managing cricket, food, and outing payment splits.

## Features

- Real App Router routes: `/`, `/people`, `/bills`, `/bills/new`, and `/summary`.
- Add friends with required name and optional phone, email, and payment account details.
- Reorder people with drag handles for faster repeated bill entry.
- Add bills with one or multiple payers.
- Split bills equally or with custom per-person line items such as Cricket and Food.
- Show paid/split remaining amounts and block over-allocation before save.
- Group bill history by date so every cricket day or outing stays separate.
- Copy, native share, or WhatsApp share full bill messages.
- Copy a single person's bill or summary message.
- Optionally include payer account details in share text.
- Installable PWA shell with manifest and service worker.

## Tech

- Next.js App Router
- React 19
- TypeScript
- Tailwind CSS
- PostgreSQL
- Drizzle ORM

## Code Structure

```text
src/app
  page.tsx                 Home route
  people/page.tsx          People route
  bills/page.tsx           Date-grouped bill history
  bills/new/page.tsx       Bill creation wizard
  summary/page.tsx         Settlement summary

src/features/cricsplit
  components               Shared mobile UI, app shell, bill rows, share actions
  state                    CricSplit provider and persistence orchestration
  views                    Route-level client views

src/lib/cricsplit          Domain types, calculations, messages, ids
src/lib/db                 Drizzle schema, lazy DB client, storage adapter
```

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, or another port if 3000 is busy.

## Database

CricSplit uses Drizzle with PostgreSQL when `DATABASE_URL` is set. Without it, development data is stored in `.data/cricsplit.json` so the app remains usable locally.

Create a `.env.local` file:

```bash
DATABASE_URL="postgres://user:password@host:5432/database"
```

Generate migrations:

```bash
npm run db:generate
```

Push schema to the configured database:

```bash
npm run db:push
```

## Production Build

```bash
npm run build
npm run start
```
