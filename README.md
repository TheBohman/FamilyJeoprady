# Jeopardale!

A Jeopardy-style trivia board built with Next.js (App Router). Data is stored
in a local JSON file by default, or in DynamoDB when configured for hosting.
The board can be edited from a built-in admin page.

**Security:** The board, answers, and write APIs currently have no
authentication. Anyone who can reach the site can read the answers and change
the board, players, or game progress. Restrict access to the site before
hosting private data or relying on it for a game.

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
  Changes are saved to the configured database when you press **Save changes**.
- **API** - `GET /api/board` returns the board document, `PUT /api/board`
  replaces board settings and clues without changing saved players or game progress.
  `GET /api/players` returns the ordered player list; `PUT /api/players`
  replaces it (validated server-side).
  `GET /api/game` returns game progress; `POST /api/game` accepts
  `{ "type": "view", "questionId": "..." }`,
  `{ "type": "complete", "questionId": "..." }`, or `{ "type": "reset" }`.

Locally, `data/db.json` is created from `lib/seed.ts` if missing. The file is
not a persistent shared database on serverless hosts; use DynamoDB on Amplify.

## Set up DynamoDB for Amplify Hosting

These instructions are for **Amplify Hosting**. If your console URL contains
`amplifygen3`, you are using the newer Amplify service instead: it uses an
environment execution role rather than an SSR Compute role. DynamoDB access
requires that role to permit `dynamodb:GetItem` and `dynamodb:PutItem` and the
environment to use full permissions. Review all permissions on the role
before enabling full permissions; the default role may have broad access.
Configure `DYNAMODB_TABLE` and `DYNAMODB_REGION` as environment variables for
the production environment; unlike Amplify Hosting, the new service provides
them to server-side runtime code directly. See the [new Amplify permissions
guide](https://docs.aws.amazon.com/amplify/latest/userguide/add-IAM-roles.html)
and [environment variable guide](https://docs.aws.amazon.com/amplify/latest/userguide/setting-env-vars.html).
The migration and DynamoDB table instructions below still apply.

These steps use the existing `data/db.json` on your computer as the source.
First make a backup and check that it contains the latest data. The migration
does not copy any changes that exist only in a deployed instance.

1. In the AWS DynamoDB console, create a table in your chosen region. For
   example, name it `FamilyJeopardy`, with **partition key** `id` (String) and
   no sort key. On-demand capacity is a simple choice for occasional use;
   check current AWS pricing and free-tier eligibility before creating it.
   Wait until the table is active. The app stores the complete board in one
   item, subject to DynamoDB's 400 KB item limit.
2. Give Amplify Hosting an SSR Compute role with access to this table. In IAM,
   create a policy using the JSON below, replacing the region, account ID, and
   table name with the actual table ARN from the DynamoDB console:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["dynamodb:GetItem", "dynamodb:PutItem"],
       "Resource": "arn:aws:dynamodb:REGION:ACCOUNT_ID:table/FamilyJeopardy"
     }]
   }
   ```

   Create an IAM role with a **custom trust policy** allowing
   `amplify.amazonaws.com` to perform `sts:AssumeRole`, attach the policy,
   and assign it to the deployed branch under Amplify **App settings → IAM
   roles → Compute role**. This is the runtime compute role, not the build
   service role. AWS documents the trust policy and console steps in its
   [SSR Compute role guide](https://docs.aws.amazon.com/amplify/hosting/userguide/amplify-SSR-compute-role.html).
   Avoid granting production access to preview branches.
3. Configure the AWS CLI on your computer with an AWS identity authorized to
   write this table, preferably short-lived credentials such as an IAM Identity
   Center profile. The Amplify Compute role does not provide credentials to
   your computer. In PowerShell, from the project directory, set the table and
   region, verify your identity, and import the file:

   ```powershell
   $env:DYNAMODB_TABLE = "FamilyJeopardy"
   $env:DYNAMODB_REGION = "us-east-1" # replace with your table's region
   # If using an IAM Identity Center profile:
   # $env:AWS_PROFILE = "your-profile"
   # aws sso login --profile $env:AWS_PROFILE
   aws sts get-caller-identity
   ```

   Stop if the identity or account is wrong. Once confirmed, run
   `npm run migrate:dynamodb`. The migration creates the
   `board` item only if it does not already exist; it will not overwrite an
   existing game. DynamoDB must be migrated before deploying the new code.
4. In Amplify Hosting, set the non-secret environment variables
   `DYNAMODB_TABLE` and `DYNAMODB_REGION` for the deployed branch. For
   Next.js SSR, add the following commands to the existing Amplify build
   settings immediately before `npm run build`, without removing any other
   required build commands:

   ```sh
   test -n "$DYNAMODB_TABLE"
   test -n "$DYNAMODB_REGION"
   env | grep -E '^(DYNAMODB_TABLE|DYNAMODB_REGION)=' >> .env.production
   ```

   See [Amplify's SSR environment variable guide](https://docs.aws.amazon.com/amplify/hosting/userguide/ssr-environment-variables.html).
   Do not put AWS credentials in these variables or commit them; the Compute
   role supplies temporary credentials at runtime.
5. Commit and deploy the code, then check the board, open and complete a
   question, reload, and confirm the progress is preserved. Also verify saving
   players and board changes. Check Amplify's server logs if a request fails.
   Once DynamoDB is enabled, subsequent changes do **not** update `data/db.json`;
   use DynamoDB backups to protect the hosted data.

Without `DYNAMODB_TABLE`, the app continues to use the local file. When the
table is configured, `DYNAMODB_REGION` is required and a missing board is an
error rather than silently replacing it with seed data. Keep production and
test branches on separate tables.

To run the local DynamoDB integration test without AWS resources, build first
with `npm run build`, then run `npm run test:dynamodb`. It uses a local mock
and does not write to AWS or modify `data/db.json`.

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
| `lib/db.ts` | Local JSON and DynamoDB database access |
| `scripts/migrate-dynamodb.mjs` | One-time JSON-to-DynamoDB migration |
| `lib/seed.ts` | Initial board content |
| `lib/types.ts` | Shared types |
