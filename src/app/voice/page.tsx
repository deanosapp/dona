import { redirect } from "next/navigation";
import { VoiceClient } from "@/components/VoiceClient";
import { getCurrentDonaUser } from "@/lib/session";

export default async function VoicePage() {
  const user = await getCurrentDonaUser();

  if (!user) redirect("/login");

  return <VoiceClient />;
}
