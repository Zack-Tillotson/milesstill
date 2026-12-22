// Where a user's roles are stored. The Role type and how to read it are in @milesstill/identity.
// Roles are server-owned (HLD section 8): the browser reads them and never writes them.

export function userRolesPath(uid: string): string {
  return `users/${uid}/roles`;
}
