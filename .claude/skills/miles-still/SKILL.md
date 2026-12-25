---
name: miles-still
description: Read and change a runner's or coach's Miles Still training data (plan, week, runs, strength, check-in notes, injuries, messages, races; for coaches the roster and their athletes) through the Miles Still API with a personal agent key. Use when the person asks about their training in Miles Still, or to log, change or note a run, strength session, injury, check-in or message there.
---

# Miles Still

Miles Still is a personal coaching app for distance runners. An athlete follows a plan, logs runs and strength sessions, writes a check-in note on how a day felt, reports injuries, and messages their coach. A coach sees the athletes they coach, writes plans, and messages and comments on their runs. Everything is per person: a key only ever reaches the data of the person who made it.

## Setup

- The key is `MILES_STILL_KEY`. The client reads it from the environment, or from a `.env` file in this skill's folder (`.claude/skills/miles-still/.env`, one line: `MILES_STILL_KEY=msk_...`). That file is git-ignored, so keep the key there and nowhere else, and keep the file readable by the owner only (`chmod 600`). A variable set in the environment wins over the file. It looks like `msk_<id>_<secret>`. Never print the key, never read or show the `.env` file, never write the key anywhere else, and never put it in a command the person can see. If it is missing, tell the person to make one: in Miles Still, open Account, then Agent access, choose a name and only the scopes the task needs, and copy the key once.
- Run the client from the repository root: `node .claude/skills/miles-still/scripts/miles-still.mjs <command>`. It needs no install. Run it with no arguments to see every command and its usage.
- **Pick the first command by the key's role.** To check that the key works, an athlete's key runs `plan`, and a coach's key runs `roster`. A coach account is not an athlete, so a coach key can never hold the athlete scopes, and `plan`, `week`, `runs`, `strength`, `notes`, `injuries`, `messages`, `races`, `check-in` and the rest of the `me` commands will always be refused for it. Do not use `plan` as a test on a coach key. If you do not know the role, ask the person.
- Output is JSON on stdout. A failure is JSON on stderr and exit code 1. A mistake in the command itself exits 2 and sends nothing.

## Scopes: ask for the smallest set

Each command needs one scope. A key with too few scopes is refused with `403`, and the message names the missing scope. Tell the person which scope to add in Agent access, and do not try another route to the same data.

| Scope | Commands |
| --- | --- |
| `plan:read` | `plan`, `week` |
| `runs:read` | `runs` |
| `runs:write` | `log-run`, `edit-run`, `delete-run` (manual runs only) |
| `strength:read` | `strength` |
| `strength:write` | `log-strength`, `edit-strength`, `delete-strength` (manual sessions only) |
| `notes:read` | `notes` |
| `notes:write` | `set-notes`, `clear-notes` |
| `injuries:read` | `injuries` |
| `injuries:write` | `report-injury`, `injury-update`, `heal-injury` |
| `messages:read` | `messages`, `comments`, `athlete-messages`, `athlete-comments` |
| `messages:write` | `send-message`, `comment`, `athlete-send-message`, `athlete-comment` |
| `race:read` | `races` |
| `race:write` | `check-in` |
| `roster:read` | `roster` (coach) |
| `athletes:read` | `athlete` (coach, one athlete, read only) |
| `plans:write` | `save-plan`, `assign-plan` (coach) |

A coach who writes plans needs `roster:read` too, to find the athlete's id, and `athletes:read` to see what the athlete already has. A key with only `plans:write` can save and assign a plan if it is given the athlete id, and nothing else.

Athletes cannot change their plan. Coaches cannot read an athlete they no longer coach; the API refuses that.

## Coaches

A key is for one role. An athlete's key reads its own plan with `plan`. A coach's key cannot, and gets `missing-scope` for `plan`, so start a coach's session with `roster`.

1. `roster` lists the athletes the coach coaches. Use the `athleteId` from it. Never guess an id.
2. `athlete ATHLETE_ID week FROM TO` or `athlete ATHLETE_ID plan` reads an athlete, if the key has `athletes:read`.
3. To write a plan, save a draft and then assign it. To take a plan back off an athlete, run `remove-plan ATHLETE_ID PLAN_ID --yes`. That deletes the plan and all its workouts from the athlete's week, and clears the match on any run that was matched to them (the run itself stays). To delete a draft that was never assigned, run `delete-draft PLAN_ID --yes`. Both need `plans:write`, and both are irreversible: confirm with the person first, and say how many workouts the plan holds. Both need `plans:write`. Write the body to a file, for example `plan.json`, then run `save-plan ATHLETE_ID --file plan.json`. The reply has the `planId`. Assigning a draft is `assign-plan ATHLETE_ID PLAN_ID --yes`, and it puts the plan in front of the athlete, so confirm first.

The plan body:

```json
{
  "plan": { "name": "Spring 10K", "description": "Optional.", "startDate": "2027-03-01", "endDate": "2027-03-28" },
  "workouts": [
    { "date": "2027-03-02", "title": "Easy run", "type": "easy", "distanceMetres": 8000, "durationSeconds": 2880, "zone": 2 },
    { "date": "2027-03-04", "title": "Strength", "type": "strength", "durationSeconds": 2700 }
  ]
}
```

- `startDate` and `endDate` are `YYYY-MM-DD`. Every workout's `date` must fall inside them.
- `type` is one of `easy`, `long`, `tempo`, `intervals`, `recovery`, `race`, `rest`, `cross`, `strength`.
- `zone` is 1 to 5, and optional. `notes` is optional, up to 1,000 characters. `title` is up to 120 characters. The plan name is up to 120 characters, and the description up to 2,000.
- Distances are metres and durations are seconds in the body, as with runs.
- Saving a plan again with the same `planId` in the body replaces that draft. Send the id from the first reply to change it.

## Commands

Dates are `YYYY-MM-DD`. Durations are `44:00`, `1:05:30` or plain seconds. Distances are `--km`, `--mi` or `--meters`, and the client sends meters.

- Reads: `plan`, `week FROM TO`, `runs FROM TO`, `strength FROM TO`, `notes FROM TO`, `injuries`, `messages [--limit N]`, `comments LOG_ID`, `races`, `roster`, `athlete ATHLETE_ID plan|week|logs|strength|notes|injuries [FROM TO]`, `athlete-messages ATHLETE_ID`, `athlete-comments ATHLETE_ID LOG_ID`.
- Runs: `log-run DATE --km 8 --duration 44:00 [--zone 1-5] [--feeling 1-10] [--comment TEXT]`; `edit-run DATE ID [fields] [--clear zone,feeling,comment]`; `delete-run DATE ID --yes`.
- Strength: `log-strength DATE --duration 45:00 [--name TEXT] [--zone N] [--sets N] [--reps N]`; `edit-strength DATE ID [fields] [--new-date DATE]`; `delete-strength DATE ID --yes`.
- Notes: `set-notes DATE [--feeling 1-10] [--comment TEXT]`; `clear-notes DATE --yes`.
- Injuries: `report-injury --title TEXT --severity SEVERITY --started-on DATE [--note TEXT]`; `injury-update ID [--severity SEVERITY] [--note TEXT]`; `heal-injury ID [--note TEXT]`.
- Messages: `send-message --text TEXT`; `comment LOG_ID --text TEXT`. Coach: `athlete-send-message ATHLETE_ID --text TEXT`; `athlete-comment ATHLETE_ID LOG_ID --text TEXT`.
- Races: `check-in EVENT_ID --note TEXT [--place TEXT]`.
- Coach plans: `save-plan ATHLETE_ID --file plan.json`; `assign-plan ATHLETE_ID PLAN_ID --yes`; `remove-plan ATHLETE_ID PLAN_ID --yes`; `delete-draft PLAN_ID --yes`.
- Anything else under `/v1/`: `request METHOD PATH [--query a=1] [--file body.json]`. Prefer a named command.

Writes send an `Idempotency-Key` for you. If a write fails in a way that might have gone through (a timeout, a dropped connection, a `500`), check the state with a read before writing again. If you do retry, pass the same `--idempotency-key VALUE` so the write happens once.

## Rules for the agent

- **Never invent data.** Log a run only if the person says it happened, with the distance and time they gave. Do not estimate a distance, a time or a feeling, and do not add a note they did not ask for.
- **Ask before anything that cannot be undone or that another person will see.** That means deleting a run, session or notes, assigning a plan, and sending a message or comment. Show the exact text or change first, and run the command only after a yes in the conversation. The client also refuses those commands without `--yes`, which is the point to ask.
- **Imported runs and sessions are read only here.** A run or session that came from Garmin cannot be edited or deleted through the API; the API says so. Tell the person to change it in Garmin.
- **Dates are the person's local day.** If you do not know the person's date or time zone, ask before logging a run or check-in. Do not log to a day you guessed.
- **Units.** Storage is meters and seconds. The API has no route for the person's unit setting, so show distances in both kilometers and miles unless the person has said which they use.
- **Keep the key out of the output.** Quote the person's data, not the key or any part of it.
- **Failures.** `401`: the key is wrong, expired or revoked. Ask the person to make a new key. `403`: the key lacks a scope (see the table) or the person no longer has the role. `422`: the message says which field is wrong; fix it and say what you changed. `429`: wait for `retryAfterSeconds` and try again. Say plainly when something did not work.

## What the API does not do

Photos on notes, Garmin connection and disconnection, changes to roles or status, coach applications, and managing keys are all outside the API. Point the person to the app for them.
