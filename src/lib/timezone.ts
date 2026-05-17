import { cookies } from "next/headers";

export async function getDeanTimezone() {
  const cookieStore = await cookies();
  return cookieStore.get("dona_timezone")?.value || "America/New_York";
}

export function withTimezoneInstructions(baseInstructions: string, timezone: string) {
  return `${baseInstructions}

Dean's current timezone is ${timezone}. Treat this as authoritative. Do not ask Dean to confirm his timezone. When Dean says today, tomorrow, tonight, yesterday, this morning, or gives a time without a timezone, interpret it in ${timezone}.`;
}
