# Jeopardale!

A Jeopardy-style trivia board built with Next.js (App Router). The board data
lives in a local NoSQL document file (`data/db.json`, managed with
[lowdb](https://github.com/typicode/lowdb)) and can be edited from a built-in
admin page.

## Getting started

```bash
npm install
npm run dev
```

- Board: <http://localhost:3000/>
- Admin: <http://localhost:3000/admin>
- Players: <http://localhost:3000/admin/players>

### Production

```powershell
pnpm build
if ($LASTEXITCODE -eq 0) { pnpm start }
```

`start` serves the last successful production build; it does not build the
app. After source changes, rebuild before starting. If the build fails, fix
the reported error before running `start`; incomplete output can cause
missing-manifest errors. Use `pnpm dev` for development instead.

## How it works

- **Board (`/`)** - Shows the Single-round categories by default. In
  multiple-round mode, buttons above the board switch between Single,
  Double, and Final rounds. Viewed tiles stay cleared when switching rounds
  or reloading. Click a
  tile to reveal the clue, then use **Show answer** to reveal the response.
  Clicking elsewhere on the question does not reveal the answer. Click the
  response or **Done** to finish the turn. The answer screen also shows the
  category and question value. Opening a clue saves it as viewed immediately,
  so reloading while a clue is open also leaves its tile cleared.
  **Start a new game** clears viewed/completed questions across all rounds
  and resets the turn to the first player without changing players, their
  order, or board settings. With players added, this button sits below the
  players box on desktop and above the board on mobile. Each clue opens with a paused
  30-second countdown; use
  **Start**, **Pause**, and **Resume** without revealing the response. The
  countdown stops at zero and resets for each opened clue.
  Tile values are `row x 100` (100-500).
- **Players (`/admin/players`)** - Add, rename, remove, or reorder players
  by dragging (or using **Up**/**Down**), then press **Save players** to store
  the roster and turn order in the database. Errors are shown if saving fails.
  The board shows a read-only player list and turn marker in a left sidebar.
  A new game starts with the first player marked. Completing a question moves
  the marker to the next player, wrapping to the first after the last.
  Reordering during play keeps the current player marked; before the first
  completed question, the first player in the new order is marked.
  Reloading the board restores viewed questions and the current player.
- **Admin (`/admin`)** - Edit category titles, clues and responses; add or
  remove categories and clues per round. Set **Page title** to customize the
  browser tab title and all admin headings (default: **Jeopradale!**).
  Category names can include `{siteTitle}` to follow this setting; the default
  Final category uses `Final {siteTitle}`.
  Use the **Header row color**, **Odd row color**, and **Even row color**
  pickers to set category header, tile, and question/response background
  colors. **Header text color**, **Odd row text color**, and **Even row text
  color** control header text, tile values, and clue/response text (default:
  white). **Reset colors to defaults** restores gold headers, green odd rows,
  red even rows, and white text; press **Save changes** to apply the reset.
  **Game rounds** selects a single-round
  game or enables navigation to all three rounds; hidden rounds stay editable
  and their data is preserved.
  Changes are written to
  `data/db.json` when you press **Save changes**.
- **API** - `GET /api/board` returns the board document, `PUT /api/board`
  replaces board settings and clues without changing saved players or game progress.
  `GET /api/players` returns the ordered player list; `PUT /api/players`
  replaces it (validated server-side).
  `GET /api/game` returns game progress; `POST /api/game` accepts
  `{ "type": "view", "questionId": "..." }`,
  `{ "type": "complete", "questionId": "..." }`, or `{ "type": "reset" }`.

`data/db.json` is created from `lib/seed.ts` the first time the app reads the
database. Delete the file to reset to the seed data.

## Project layout

| Path | Purpose |
| --- | --- |
| `app/page.tsx` | Game board page |
| `app/admin/page.tsx` | Admin editor page |
| `app/admin/players/page.tsx` | Player management page |
| `app/api/board/route.ts` | Read/write API for the board document |
| `components/Board.tsx`, `components/Block.tsx` | Board UI |
| `components/AdminEditor.tsx` | Admin editor UI |
| `components/PlayersEditor.tsx`, `components/PlayersList.tsx` | Reorderable player editor and read-only board list |
| `lib/db.ts` | lowdb JSON file database access |
| `lib/seed.ts` | Initial board content |
| `lib/types.ts` | Shared types |
