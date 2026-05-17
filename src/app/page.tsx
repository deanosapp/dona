import { redirect } from "next/navigation";
import { Dashboard } from "@/components/Dashboard";
import { getCurrentDonaUser } from "@/lib/session";

export default async function Home() {
  const user = await getCurrentDonaUser();

  if (!user) redirect("/login");

  return <Dashboard />;
}
