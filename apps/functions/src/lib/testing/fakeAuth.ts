// An in-memory stand-in for the Admin Auth operations the callables use. Claims are checked against the
// limit that Firebase enforces (1000 bytes), and a missing account fails with the same error code.
import type { AuthLike, AuthUser } from "../deps";

export class FakeAuth implements AuthLike {
  readonly users = new Map<string, AuthUser>();
  readonly claims = new Map<string, object>();
  /** Accounts whose refresh tokens were revoked, in the order they were revoked. */
  readonly revoked: string[] = [];

  addUser(user: AuthUser): void {
    this.users.set(user.uid, { ...user });
  }

  async getUser(uid: string): Promise<AuthUser> {
    const user = this.users.get(uid);
    if (!user) throw Object.assign(new Error("There is no user record corresponding to the provided identifier."), { code: "auth/user-not-found" });
    return { ...user, customClaims: this.claims.get(uid) as Record<string, unknown> | undefined };
  }

  /** Looks an account up by email, as the Admin SDK does. Fails with `auth/user-not-found` when no account has the email. */
  async getUserByEmail(email: string): Promise<AuthUser> {
    const user = [...this.users.values()].find((candidate) => candidate.email === email);
    if (!user) throw Object.assign(new Error("There is no user record corresponding to the provided identifier."), { code: "auth/user-not-found" });
    return this.getUser(user.uid);
  }

  async setCustomUserClaims(uid: string, claims: object): Promise<void> {
    if (!this.users.has(uid)) throw Object.assign(new Error("no user"), { code: "auth/user-not-found" });
    const json = JSON.stringify(claims);
    if (new TextEncoder().encode(json).length > 1000) throw new Error("Custom claims payload exceeds 1000 bytes.");
    this.claims.set(uid, JSON.parse(json) as object);
  }

  async revokeRefreshTokens(uid: string): Promise<void> {
    if (!this.users.has(uid)) throw Object.assign(new Error("no user"), { code: "auth/user-not-found" });
    this.revoked.push(uid);
  }
}
