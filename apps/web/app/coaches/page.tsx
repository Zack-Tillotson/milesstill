import { PlaceholderView } from "../../src/views/Placeholder/PlaceholderView";
import { SiteHeader } from "../../src/views/Shared/SiteHeader";

export default function Page() {
  return (
    <>
      <SiteHeader />
      <PlaceholderView routeId="coach-public" />
    </>
  );
}
