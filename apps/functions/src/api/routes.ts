// The API's routes (D-124). Each route names the scope a key needs. The handlers are the ones the app's writes use, so a rule is
// not written twice. Athlete routes live under /v1/me and act for the key's own person; coach routes under /v1/coach act for an
// athlete the coach still coaches.
import { saveRaceEvent } from "../callables/raceDay";
import { readComments, readInjuries, readLogs, readMessages, readNotes, readPlans, readRaces, readStrength, readWeek } from "./handlers/reads";
import { addInjuryUpdate, addRaceCheckIn, changeRun, changeStrength, commentOnRun, createRun, createStrength, healInjuryFor, removeRun, removeStrength, reportInjuryFor, sendMessage, writeNotes } from "./handlers/writes";
import { dateOf, objectBody, rangeOf } from "./handlers/common";
import { assignAthletePlan, deleteCoachDraft, forAthlete, removeAthletePlan, roster, saveAthletePlan } from "./coach";
import type { Route } from "./router";
import { ApiError } from "./errors";

/** The most messages one read returns. */
const MESSAGE_PAGE = 50;

function limitOf(value: string | undefined): number {
  if (value === undefined) return MESSAGE_PAGE;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > MESSAGE_PAGE) throw new ApiError(400, "invalid-argument", `limit must be a whole number from 1 to ${MESSAGE_PAGE}.`);
  return n;
}

const me = (ctx: { principal: { uid: string } }) => ctx.principal.uid;

export const routes: Route[] = [
  // ---- Athlete: plan and week --------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/plan", scope: "plan:read", run: (ctx) => readPlans(ctx.deps, me(ctx)) },
  { method: "GET", pattern: "/v1/me/week", scope: "plan:read", run: (ctx) => readWeek(ctx.deps, me(ctx), rangeOf(ctx.query)).then((r) => r.workouts) },

  // ---- Athlete: runs -----------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/logs", scope: "runs:read", run: (ctx) => readLogs(ctx.deps, me(ctx), rangeOf(ctx.query)) },
  { method: "POST", pattern: "/v1/me/logs", scope: "runs:write", write: true, run: async (ctx) => ({ status: 201, body: await createRun(ctx.deps, me(ctx), ctx.body) }) },
  { method: "PATCH", pattern: "/v1/me/logs/:date/:id", scope: "runs:write", write: true, run: (ctx, p) => changeRun(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id, ctx.body) },
  { method: "DELETE", pattern: "/v1/me/logs/:date/:id", scope: "runs:write", write: true, run: async (ctx, p) => (await removeRun(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id), { deleted: true }) },
  { method: "GET", pattern: "/v1/me/logs/:logId/comments", scope: "messages:read", run: (ctx, p) => readComments(ctx.deps, me(ctx), p.logId) },
  { method: "POST", pattern: "/v1/me/logs/:logId/comments", scope: "messages:write", write: true, run: async (ctx, p) => ({ status: 201, body: await commentOnRun(ctx.deps, me(ctx), p.logId, me(ctx), ctx.body) }) },

  // ---- Athlete: strength -------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/strength", scope: "strength:read", run: (ctx) => readStrength(ctx.deps, me(ctx), rangeOf(ctx.query)) },
  { method: "POST", pattern: "/v1/me/strength", scope: "strength:write", write: true, run: async (ctx) => ({ status: 201, body: await createStrength(ctx.deps, me(ctx), ctx.body) }) },
  { method: "PATCH", pattern: "/v1/me/strength/:date/:id", scope: "strength:write", write: true, run: (ctx, p) => changeStrength(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id, ctx.body) },
  { method: "DELETE", pattern: "/v1/me/strength/:date/:id", scope: "strength:write", write: true, run: async (ctx, p) => (await removeStrength(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id), { deleted: true }) },

  // ---- Athlete: check-in notes -------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/notes", scope: "notes:read", run: (ctx) => readNotes(ctx.deps, me(ctx), rangeOf(ctx.query)) },
  { method: "PUT", pattern: "/v1/me/notes/:date", scope: "notes:write", write: true, run: (ctx, p) => writeNotes(ctx.deps, me(ctx), dateOf(p.date, "date"), ctx.body) },

  // ---- Athlete: injuries -------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/injuries", scope: "injuries:read", run: (ctx) => readInjuries(ctx.deps, me(ctx)) },
  { method: "POST", pattern: "/v1/me/injuries", scope: "injuries:write", write: true, run: async (ctx) => ({ status: 201, body: await reportInjuryFor(ctx.deps, me(ctx), ctx.body) }) },
  { method: "POST", pattern: "/v1/me/injuries/:id/updates", scope: "injuries:write", write: true, run: async (ctx, p) => ({ status: 201, body: await addInjuryUpdate(ctx.deps, me(ctx), p.id, ctx.body) }) },
  { method: "POST", pattern: "/v1/me/injuries/:id/heal", scope: "injuries:write", write: true, run: async (ctx, p) => ({ status: 201, body: await healInjuryFor(ctx.deps, me(ctx), p.id, ctx.body) }) },

  // ---- Athlete: messages -------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/messages", scope: "messages:read", run: (ctx) => readMessages(ctx.deps, me(ctx), limitOf(ctx.query.limit)) },
  { method: "POST", pattern: "/v1/me/messages", scope: "messages:write", write: true, run: async (ctx) => ({ status: 201, body: await sendMessage(ctx.deps, me(ctx), me(ctx), ctx.body) }) },

  // ---- Athlete: races ----------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/races", scope: "race:read", run: (ctx) => readRaces(ctx.deps, me(ctx)) },
  { method: "PUT", pattern: "/v1/me/races/:id", scope: "race:write", write: true, run: (ctx, p) => saveRaceEvent.handle({ auth: { uid: me(ctx) }, data: { ...objectBody(ctx.body), eventId: p.id } }, ctx.deps) },
  { method: "POST", pattern: "/v1/me/races/:id/check-ins", scope: "race:write", write: true, run: async (ctx, p) => ({ status: 201, body: await addRaceCheckIn(ctx.deps, me(ctx), p.id, ctx.body) }) },

  // ---- Coach -------------------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/coach/roster", scope: "roster:read", run: (ctx) => roster(ctx.deps, me(ctx)) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/plan", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readPlans(ctx.deps, p.athleteId)) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/week", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), (await readWeek(ctx.deps, p.athleteId, rangeOf(ctx.query))).workouts) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/logs", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readLogs(ctx.deps, p.athleteId, rangeOf(ctx.query))) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/strength", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readStrength(ctx.deps, p.athleteId, rangeOf(ctx.query))) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/notes", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readNotes(ctx.deps, p.athleteId, rangeOf(ctx.query))) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/injuries", scope: "athletes:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readInjuries(ctx.deps, p.athleteId)) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/messages", scope: "messages:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readMessages(ctx.deps, p.athleteId, limitOf(ctx.query.limit))) },
  { method: "POST", pattern: "/v1/coach/athletes/:athleteId/messages", scope: "messages:write", write: true, run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), { status: 201, body: await sendMessage(ctx.deps, p.athleteId, me(ctx), ctx.body) }) },
  { method: "GET", pattern: "/v1/coach/athletes/:athleteId/logs/:logId/comments", scope: "messages:read", run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), readComments(ctx.deps, p.athleteId, p.logId)) },
  { method: "POST", pattern: "/v1/coach/athletes/:athleteId/logs/:logId/comments", scope: "messages:write", write: true, run: async (ctx, p) => (await forAthlete(ctx.deps, me(ctx), p.athleteId), { status: 201, body: await commentOnRun(ctx.deps, p.athleteId, p.logId, me(ctx), ctx.body) }) },
  { method: "POST", pattern: "/v1/coach/athletes/:athleteId/plans", scope: "plans:write", write: true, run: async (ctx, p) => saveAthletePlan(ctx.deps, me(ctx), p.athleteId, ctx.body) },
  { method: "POST", pattern: "/v1/coach/athletes/:athleteId/plans/:planId/assign", scope: "plans:write", write: true, run: (ctx, p) => assignAthletePlan(ctx.deps, me(ctx), p.athleteId, p.planId) },
  { method: "DELETE", pattern: "/v1/coach/athletes/:athleteId/plans/:planId", scope: "plans:write", write: true, run: async (ctx, p) => (await removeAthletePlan(ctx.deps, me(ctx), p.athleteId, p.planId), { deleted: true }) },
  { method: "DELETE", pattern: "/v1/coach/plans/:planId", scope: "plans:write", write: true, run: async (ctx, p) => (await deleteCoachDraft(ctx.deps, me(ctx), p.planId), { deleted: true }) },
];

