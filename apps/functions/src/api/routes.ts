// The API's routes (D-124). Each route names the scope a key needs. The handlers are the ones the app's writes use, so a rule is
// not written twice. Athlete routes live under /v1/me and act for the key's own person.
import { saveRaceEvent } from "../callables/raceDay";
import { savePlan } from "../callables/training";
import { readInjuries, readLogs, readNotes, readPlan, readRace, readStrength, readWeek } from "./handlers/reads";
import { addInjuryUpdate, addRaceCheckIn, changeRun, changeStrength, createRun, createStrength, healInjuryFor, removeRun, removeStrength, reportInjuryFor, writeNotes } from "./handlers/writes";
import { dateOf, objectBody, rangeOf } from "./handlers/common";
import type { Route } from "./router";
const me = (ctx: { principal: { uid: string } }) => ctx.principal.uid;

export const routes: Route[] = [
  // ---- Athlete: plan and week --------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/plan", scope: "plan:read", run: (ctx) => readPlan(ctx.deps, me(ctx)) },
  // The same callable the app's plan page saves with. The key's owner is checked on every request (api/auth.ts), so the
  // owner claim the callable asks for is already met here.
  { method: "PUT", pattern: "/v1/me/plan", scope: "plan:write", write: true, run: (ctx) => savePlan.handle({ auth: { uid: me(ctx), token: { owner: true } }, data: objectBody(ctx.body) }, ctx.deps) },
  { method: "GET", pattern: "/v1/me/week", scope: "plan:read", run: (ctx) => readWeek(ctx.deps, me(ctx), rangeOf(ctx.query)).then((r) => r.workouts) },

  // ---- Athlete: runs -----------------------------------------------------------------------------------------------------
  { method: "GET", pattern: "/v1/me/logs", scope: "runs:read", run: (ctx) => readLogs(ctx.deps, me(ctx), rangeOf(ctx.query)) },
  { method: "POST", pattern: "/v1/me/logs", scope: "runs:write", write: true, run: async (ctx) => ({ status: 201, body: await createRun(ctx.deps, me(ctx), ctx.body) }) },
  { method: "PATCH", pattern: "/v1/me/logs/:date/:id", scope: "runs:write", write: true, run: (ctx, p) => changeRun(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id, ctx.body) },
  { method: "DELETE", pattern: "/v1/me/logs/:date/:id", scope: "runs:write", write: true, run: async (ctx, p) => (await removeRun(ctx.deps, me(ctx), dateOf(p.date, "date"), p.id), { deleted: true }) },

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


  // ---- Athlete: races ----------------------------------------------------------------------------------------------------
  // The owner has one race (ADR-027). The save is the same callable the app's race page saves with, so the owner check is the
  // one the callable makes; the key's owner is checked on every request (api/auth.ts), so the claim is already met here.
  { method: "GET", pattern: "/v1/me/race", scope: "race:read", run: (ctx) => readRace(ctx.deps, me(ctx)) },
  { method: "PUT", pattern: "/v1/me/race", scope: "race:write", write: true, run: (ctx) => saveRaceEvent.handle({ auth: { uid: me(ctx), token: { owner: true } }, data: objectBody(ctx.body) }, ctx.deps) },
  { method: "POST", pattern: "/v1/me/race/check-ins", scope: "race:write", write: true, run: async (ctx) => ({ status: 201, body: await addRaceCheckIn(ctx.deps, me(ctx), ctx.body) }) },

];

