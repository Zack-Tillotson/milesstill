// The one HTTP function the app exposes (D-124, ADR-025). Firebase Hosting forwards `/api/**` to it. It turns the HTTP request
// into the plain `Request` the router takes, and the router's answer into JSON. It sets no CORS headers, so a web page on another
// site cannot call it from a browser: the API is for agents and scripts that hold a key.
import { onRequest } from "firebase-functions/v2/https";
import { productionDeps, type Deps } from "../lib/deps";
import { routes } from "./routes";
import { dispatch, type Request, type Response } from "./router";

/** `/api/v1/me/week` and `/v1/me/week` are the same route: Hosting keeps the `/api` prefix, a direct call does not. */
export function routePath(path: string): string {
  return path.replace(/^\/api(?=\/)/, "");
}

export function toRequest(raw: { method: string; path: string; query: Record<string, unknown>; headers: Record<string, unknown>; body: unknown }): Request {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw.query)) query[key] = typeof value === "string" ? value : undefined;
  const headers: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw.headers)) headers[key.toLowerCase()] = typeof value === "string" ? value : undefined;
  return { method: raw.method.toUpperCase(), path: routePath(raw.path), query, headers, body: raw.body };
}

/** Runs one request. Exported so tests call it with fake deps. */
export function handleApiRequest(request: Request, deps: Deps): Promise<Response> {
  return dispatch(request, routes, deps);
}

export const api = onRequest({ maxInstances: 10, invoker: "public" }, async (req, res) => {
  const response = await handleApiRequest(toRequest(req), productionDeps());
  res.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...response.headers });
  res.status(response.status).json(response.body);
});
