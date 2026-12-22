"use client";

import { useMemo } from "react";
import { Stack } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { useSubscription } from "../../hooks/useSubscription";
import { useIdentityPorts } from "../../IdentityProvider";
import { sortUsers } from "../../model/users";
import type { UserSummary } from "../../ports";
import { hasAccess, type Role } from "../../roles";
import { useSession } from "../../session";
import { UserCard } from "./components/UserCard";

// Admin: every user, their roles and status, and the actions on them (FR-002). Guarded like the applications view.
export function AdminUsersView() {
  const { roles } = useSession();
  const ports = useIdentityPorts();
  const isAdmin = hasAccess(roles, ["admin"]);

  const list = useSubscription<UserSummary[]>(
    isAdmin ? (onChange, onError) => ports.admin.subscribeUsers(onChange, onError) : null,
    [ports, isAdmin],
  );
  const everyone = useMemo(() => (list.data ? sortUsers(list.data) : []), [list.data]);

  if (!isAdmin) {
    return <EmptyState title="Admins only" description="Only an admin can manage users." />;
  }

  return (
    <Stack gap="lg">
      <PageHeader title="Users" description="Roles and status for every account. Suspending an account stops it using the app." />
      {list.loading ? <LoadingState label="Loading users" /> : null}
      {list.error ? <ErrorState message="The users could not be loaded." /> : null}
      {list.data && everyone.length === 0 ? (
        <EmptyState title="No users yet" description="Accounts appear here after their first sign-in." />
      ) : null}
      {everyone.map((user) => (
        <UserCard
          key={user.uid}
          user={user}
          everyone={everyone}
          onSetRoles={async (next: Role[]) => {
            await ports.admin.setRoles({ uid: user.uid, roles: next });
          }}
          onSetStatus={async (status) => {
            await ports.admin.setStatus({ uid: user.uid, status });
          }}
        />
      ))}
    </Stack>
  );
}
