"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The old address of Check-in (it was called the diary). Bookmarks and the home-screen shortcut land here, and are sent on.
export default function Page() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app/check-in/");
  }, [router]);
  return null;
}
