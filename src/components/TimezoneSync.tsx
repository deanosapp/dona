"use client";

import { useEffect } from "react";

export function TimezoneSync() {
  useEffect(() => {
    window.setTimeout(() => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!timezone) return;

      document.cookie = `dona_timezone=${encodeURIComponent(timezone)}; path=/; max-age=31536000; sameSite=lax`;
    }, 0);
  }, []);

  return null;
}
