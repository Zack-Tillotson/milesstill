import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SessionProvider, useSession } from "./session";

function Show() {
  const { uid } = useSession();
  return createElement("span", null, uid);
}

describe("session", () => {
  it("gives views the signed-in user", () => {
    const html = renderToStaticMarkup(
      createElement(SessionProvider, { session: { uid: "u1" }, children: createElement(Show) }),
    );
    expect(html).toContain("u1");
  });

  it("refuses to render outside a session", () => {
    expect(() => renderToStaticMarkup(createElement(Show))).toThrow(/SessionProvider/);
  });
});
