---
name: miles-still
description: Read and change a runner's training data in Miles Still (plan, week, runs, strength, diary, injuries, race) through the Miles Still API with a personal agent key. Use when the person asks about their training in Miles Still, or to set the plan, log, change or delete a run or strength session, write a diary entry, report an injury, or save the race or add a race-day check-in there.
---

# Miles Still

Miles Still is one runner's race-training site. The owner has one plan, one race, runs and strength sessions, a training diary with one entry a day, and injuries. A key acts for the owner, and only within the scopes it was given. Nobody else's data is reachable from a key.

## Setup

- The key is `MILES_STILL_KEY`. The client reads it from the environment, or from a `.env` file in this skill's folder (`.claude/skills/miles-still/.env`, one line: `MILES_STILL_KEY=msk_...`). That file is git-ignored, so keep the key there and nowhere else, and keep the file readable by the owner only (`chmod 600`). A variable set in the environment wins over the file. It looks like `msk_<id>_<secret>`. Never print the key, never read or show the `.env` file, never write the key anywhere else, and never put it in a command the person can see. If it is missing, tell the person to make one: in Miles Still, open Account, then Agent access, choose a name and only the scopes the task needs, and copy the key once.
- Run the client from the repository root: `node .claude/skills/miles-still/scripts/miles-still.mjs <command>`. It needs no install. Run it with no arguments to see every command and its usage.
- To check that the key works, run `plan`. It needs `plan:read`.
- Output is JSON on stdout. A failure is JSON on stderr and exit code 1. A mistake in the command itself exits 2 and sends nothing.

## Scopes: ask for the smallest set

Each command needs one scope. A key with too few scopes is refused with `403`, and the message names the missing scope. Tell the person which scope to add in Account, then Agent access, and do not try another route to the same data.

| Scope | Commands |
| --- | --- |
| `plan:read` | `plan`, `week` |
| `plan:write` | `set-plan` |
| `runs:read` | `runs` |
| `runs:write` | `log-run`, `edit-run`, `delete-run` (manual runs only) |
| `strength:read` | `strength` |
| `strength:write` | `log-strength`, `edit-strength`, `delete-strength` (manual sessions only) |
| `diary:read` | `diary` |
| `diary:write` | `set-diary`, `clear-diary` |
| `injuries:read` | `injuries` |
| `injuries:write` | `report-injury`, `injury-update`, `heal-injury` |
| `race:read` | `race` |
| `race:write` | `set-race`, `check-in` |

## Commands

Dates are `YYYY-MM-DD`. Durations are `44:00`, `1:05:30` or plain seconds. Distances are `--km`, `--mi` or `--meters`, and the client sends meters.

- **Plan and week:** `plan`; `set-plan --file plan.json` (or `--json '{...}'`); `week FROM TO`.
- **Runs:** `runs FROM TO`; `log-run DATE --km 8 --duration 44:00 [--zone 1-5] [--feeling 1-10] [--comment TEXT]`; `edit-run DATE ID [fields] [--clear zone,feeling,comment]`; `delete-run DATE ID --yes`.
- **Strength:** `strength FROM TO`; `log-strength DATE --duration 45:00 [--name TEXT] [--zone N] [--sets N] [--reps N]`; `edit-strength DATE ID [fields] [--new-date DATE]`; `delete-strength DATE ID --yes`.
- **Diary:** `diary FROM TO`; `set-diary DATE [--feeling 1-10] [--comment TEXT]`; `clear-diary DATE --yes`.
- **Injuries:** `injuries`; `report-injury --title TEXT --severity SEVERITY --started-on DATE [--note TEXT]`; `injury-update ID [--severity SEVERITY] [--note TEXT]`; `heal-injury ID [--note TEXT]`. Severity is `noticed`, `managing` or `needs-attention`.
- **Race:** `race`; `set-race --name TEXT --date DATE [--notes TEXT] [--goal-km N | --goal-mi N | --goal-meters N] [--goal-pace M:SS] [--units km|mi] [--share-notes yes|no] [--share-check-ins yes|no] [--comments on|off] [--clear goal-distance,goal-pace,units]`; `check-in --note TEXT [--place TEXT]`.
- **Anything else** under `/v1/`: `request METHOD PATH [--query a=1] [--file body.json]`. Prefer a named command.

Writes send an `Idempotency-Key` for you. If a write fails in a way that might have gone through (a timeout, a dropped connection, a `500`), check the state with a read before writing again. If you do retry, pass the same `--idempotency-key VALUE` so the write happens once.

### The plan

`set-plan` replaces the whole plan. It sends one `PUT` with this body, read from a file:

```json
{
  "startDate": "2027-03-01",
  "description": "Optional.",
  "workouts": [
    { "id": "w-kept-id", "date": "2027-03-02", "title": "Easy run", "type": "easy", "distanceMetres": 8000, "durationSeconds": 2880, "zone": 2 },
    { "date": "2027-03-04", "title": "Strength", "type": "strength", "durationSeconds": 2700 }
  ]
}
```

- **The end is the race.** Once the race is saved, leave `endDate` out. The server sets the plan's end to the race date and ignores any end sent. Until a race is saved, send `endDate` (`YYYY-MM-DD`, not before `startDate`).
- Every workout's `date` must fall between `startDate` and the end.
- `type` is one of `easy`, `long`, `tempo`, `intervals`, `recovery`, `race`, `rest`, `cross`, `strength`. `zone` is 1 to 5, and optional. `title` is up to 120 characters, `notes` up to 1,000, and `description` up to 2,000.
- **Keep ids.** Each workout's `id` comes from `week`. A workout sent without an `id` is new. A workout that was saved before and is left out of the body is removed, and any run matched to it loses the match (the run stays). So to change a plan, read `week` for its dates, and send the `id` of every workout you keep.
- Distances are meters and durations are seconds in the body, as with runs.

### The diary

The diary is one entry a day: a feeling from 1 to 10 and a comment. `set-diary` replaces the day's entry, so a field you leave out is cleared. To change one field, run `diary FROM TO` for that day and send both fields back. `clear-diary` removes the day's entry.

### The race

The owner has one race, and the plan ends on its date. `set-race` sends one `PUT`, and the server requires `--name` and `--date` on every save. To change only the notes or the share settings, run `race` first and send its name and date back. Each share choice or goal left out keeps what is stored. `--notes ""` clears the notes. A race is shared through its link in the app: the share settings here decide what followers see once they open it.

`check-in` adds a race-day note to the race, with an optional place such as `Mile 18`. The race must be saved first.

## Rules for the agent

- **Never invent data.** Log a run only if the person says it happened, with the distance and time they gave. Do not estimate a distance, a time or a feeling, and do not add a diary comment they did not ask for.
- **Ask before anything that cannot be undone or that others will see.** That means deleting a run, a strength session or a diary entry (`clear-diary`), replacing the plan (`set-plan`), and changing the race (`set-race`), since its share settings change what followers see. Show the exact change first, and run the command only after a yes in the conversation. The client also refuses the three deletes without `--yes`, which is the point to ask.
- **Show the plan before replacing it.** Read `plan` and `week` first, and tell the person what the save adds, changes and removes.
- **Imported runs and sessions are read only here.** A run or session that came from Garmin cannot be edited or deleted through the API; the API says so. Tell the person to change it in Garmin.
- **Dates are the person's local day.** If you do not know the person's date or time zone, ask before logging a run or diary entry. Do not log to a day you guessed.
- **Units.** Storage is meters and seconds. The API has no route for the person's unit setting, so show distances in both kilometers and miles unless the person has said which they use.
- **Keep the key out of the output.** Quote the person's data, not the key or any part of it.
- **Failures.** `401`: the key is wrong, expired or revoked. Ask the person to make a new key. `403`: the key lacks a scope (see the table), or the account is no longer the owner's. `404`: the id or the race is not there; read it again before you retry. `422`: the message says which field is wrong; fix it and say what you changed. `429`: wait for `retryAfterSeconds` and try again. Say plainly when something did not work.

## What the API does not do

Photos on diary entries, the race share link and its on and off switch, follower comments and their moderation, Garmin connection and disconnection, account settings, and managing keys are all outside the API. Point the person to the app for them.
