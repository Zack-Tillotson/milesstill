import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set, update } from "firebase/database";
import { ATHLETE, claims, VISITOR, OTHER_ATHLETE, useRulesEnv } from "./helpers";

const t = useRulesEnv();

describe("notifications: the owner reads them, marks them read, and dismisses them", () => {
  const notification = { id: "n-1", kind: "import", title: "One run was imported from Garmin", body: "Open it to check the figures.", link: "/app/", createdAt: 1 };
  const path = (uid = ATHLETE) => `notifications/${uid}/n-1`;

  it("lets the owner read their notifications", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `notifications/${ATHLETE}`)));
  });

  it("refuses another user, a non-owner, and a signed-out visitor reading them", async () => {
    await t.seed({ [path()]: notification });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.as(VISITOR, claims.visitor), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("lets the owner set readAt, once", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), 1_700_000_000_500));
  });

  it("lets the owner dismiss a read notification, once", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(owner, `${path()}/dismissedAt`), 2));
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 3));
  });

  it("lets the owner mark an unread notification read and dismissed in one write", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(
      update(ref(t.as(ATHLETE, claims.athlete), path()), { readAt: 1_700_000_000_500, dismissedAt: 1_700_000_000_500 }),
    );
  });

  it("refuses dismissing a notification that is unread, changing a dismissed time, or setting a non-number", async () => {
    await t.seed({ [path()]: notification });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 2));
    await t.seed({ [path()]: { ...notification, readAt: 1, dismissedAt: 2 } });
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 3));
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), "gone"));
  });

  it("refuses another user, or a non-owner, dismissing someone else's notification", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), `${path()}/dismissedAt`), 2));
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), `${path()}/dismissedAt`), 2));
  });

  it("refuses changing anything but readAt and dismissedAt, deleting, or creating a notification", async () => {
    await t.seed({ [path()]: notification });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, `${path()}/title`), "Changed"));
    await assertFails(set(ref(owner, `${path()}/body`), null));
    await assertFails(set(ref(owner, path()), { ...notification, readAt: 1, kind: "plan" }));
    await assertFails(set(ref(owner, path()), null));
    await assertFails(set(ref(owner, path("n-2")), { ...notification, id: "n-2", readAt: 1 }));
  });

  it("refuses changing a read time that is already set, or setting it to a non-number", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), 2));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), "yesterday"));
  });

  it("refuses a non-owner, or a client, writing notifications for someone else", async () => {
    await t.seed({ [path()]: notification });
    await assertFails(set(ref(t.as(VISITOR, claims.visitor), `${path()}/readAt`), 1));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `notifications/${OTHER_ATHLETE}/n-9`), { ...notification, id: "n-9" }));
  });
});
