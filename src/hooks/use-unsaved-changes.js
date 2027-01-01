"use client";

import { useEffect } from "react";

/**
 * Triggers the browser's native "Leave site? Changes you made may not be saved."
 * confirmation on refresh (F5 / Ctrl+R), tab close, or navigation while a form
 * has unsaved edits.
 */
export function useUnsavedChanges(isDirty) {
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);
}

