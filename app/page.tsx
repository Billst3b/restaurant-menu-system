import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";

export default async function HomePage() {
  const profile = await getProfile();

  if (!profile) redirect("/auth/login");
  if (profile.role === "ADMIN") redirect("/admin");
  if (profile.role === "CHEF") redirect("/kitchen");
  redirect("/waiter/dashboard");
}