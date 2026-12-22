"use client";

import { useMemo } from "react";
import { Stack } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { useSubscription } from "../../hooks/useSubscription";
import { useIdentityPorts } from "../../IdentityProvider";
import { sortForReview } from "../../model/applications";
import type { CoachApplication } from "../../model/records";
import { hasAccess } from "../../roles";
import { useSession } from "../../session";
import { ApplicationCard } from "./components/ApplicationCard";

// Admin: review coach applications (FR-002, FR-012). The route also checks the role; this guards the view too.
export function AdminApplicationsView() {
  const { roles } = useSession();
  const ports = useIdentityPorts();
  const isAdmin = hasAccess(roles, ["admin"]);

  const list = useSubscription<CoachApplication[]>(
    isAdmin ? (onChange, onError) => ports.applications.subscribe(onChange, onError) : null,
    [ports, isAdmin],
  );
  const sorted = useMemo(() => (list.data ? sortForReview(list.data) : []), [list.data]);

  if (!isAdmin) {
    return <EmptyState title="Admins only" description="Only an admin can review coach applications." />;
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="Coach applications"
        description="Approve or reject each application. Approving gives the coach role."
      />
      {list.loading ? <LoadingState label="Loading applications" /> : null}
      {list.error ? <ErrorState message="The applications could not be loaded." /> : null}
      {list.data && sorted.length === 0 ? (
        <EmptyState title="No applications yet" description="When someone applies to coach, the application appears here." />
      ) : null}
      {sorted.map((application) => (
        <ApplicationCard
          key={application.uid}
          application={application}
          onDecide={async (decision, note) => {
            await ports.admin.decideApplication({
              uid: application.uid,
              decision,
              ...(note ? { note } : {}),
            });
          }}
        />
      ))}
    </Stack>
  );
}
