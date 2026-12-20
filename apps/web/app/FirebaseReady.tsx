"use client";

import { useEffect } from "react";
import { firebaseApp } from "./firebase";

// Starts Firebase in the browser. No sign-in or data access yet, so this only proves the config works.
export function FirebaseReady() {
  useEffect(() => {
    firebaseApp();
  }, []);
  return null;
}
