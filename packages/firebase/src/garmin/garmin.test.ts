import { beforeEach, describe, expect, it, vi } from "vitest";

// The adapter is wiring: it calls the right callable with the right input, and reads the right path.
// The database and the callable wrapper are faked, so nothing touches a network.
const callGarmin = vi.fn();
vi.mock("../callables", () => ({ callGarmin }));

let lastValueListener: ((snapshot: { val: () => unknown }) => void) | undefined;
let lastErrorListener: ((error: Error) => void) | undefined;
const unsubscribe = vi.fn();
vi.mock("firebase/database", () => ({
  ref: (_db: unknown, path: string) => ({ path }),
  onValue: (
    _ref: unknown,
    onNext: (snapshot: { val: () => unknown }) => void,
    onError: (error: Error) => void,
  ) => {
    lastValueListener = onNext;
    lastErrorListener = onError;
    return unsubscribe;
  },
}));

const { createGarminPorts } = await import("./index");
const deps = { app: { name: "app" } as never, db: {} as never, uid: "alex-chen" };

describe("createGarminPorts", () => {
  beforeEach(() => {
    callGarmin.mockReset();
    lastValueListener = undefined;
    lastErrorListener = undefined;
  });

  it("connects with the key and returns the status the function sends back", async () => {
    callGarmin.mockResolvedValueOnce({ status: { athleteId: "alex-chen", state: "connected" } });
    const ports = createGarminPorts(deps);
    const status = await ports.connection.connect("key-value");
    expect(callGarmin).toHaveBeenCalledWith(deps.app, "connectGarmin", { apiKey: "key-value" });
    expect(status).toEqual({ athleteId: "alex-chen", state: "connected" });
  });

  it("disconnects through its callable with no input", async () => {
    callGarmin.mockResolvedValueOnce({ status: { athleteId: "alex-chen", state: "disconnected" } });
    const status = await createGarminPorts(deps).connection.disconnect();
    expect(callGarmin).toHaveBeenCalledWith(deps.app, "disconnectGarmin", {});
    expect(status.state).toBe("disconnected");
  });

  it("reads garminStatus for the athlete and passes the parsed record on", () => {
    const onStatus = vi.fn();
    const stop = createGarminPorts(deps).status.subscribeStatus("alex-chen", onStatus);
    lastValueListener?.({ val: () => ({ athleteId: "alex-chen", state: "needs-reconnect", lastFailureAt: 5 }) });
    expect(onStatus).toHaveBeenCalledWith({ athleteId: "alex-chen", state: "needs-reconnect", lastFailureAt: 5 });
    stop();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("passes null for a missing record, and an error for an unreadable one", () => {
    const onStatus = vi.fn();
    const onError = vi.fn();
    createGarminPorts(deps).status.subscribeStatus("alex-chen", onStatus, onError);
    lastValueListener?.({ val: () => null });
    expect(onStatus).toHaveBeenLastCalledWith(null);
    lastValueListener?.({ val: () => ({ athleteId: "alex-chen", state: "bogus" }) });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("reports a database read error to onError", () => {
    const onError = vi.fn();
    createGarminPorts(deps).status.subscribeStatus("alex-chen", () => undefined, onError);
    lastErrorListener?.(new Error("permission_denied"));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "permission_denied" }));
  });
});
