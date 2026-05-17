import { redirect } from "next/navigation";
import { ChatClient } from "@/components/ChatClient";
import { getCurrentDonaUser } from "@/lib/session";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string }>;
}) {
  const user = await getCurrentDonaUser();

  if (!user) redirect("/login");

  const params = await searchParams;

  return <ChatClient initialPrompt={params.prompt ?? ""} />;
}
