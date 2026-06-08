import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

export async function getAuthUser() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch {
    return null;
  }
}

export async function getProfile() {
  const user = await getAuthUser();
  if (!user) return null;

  let profile = await prisma.profile.findUnique({ where: { id: user.id } });

  // Auto-criar profile se não existir (pode acontecer em convites/OAuth)
  if (!profile && user.email) {
    const role = (user.user_metadata?.role as Role) ?? "WAITER";
    profile = await prisma.profile.create({
      data: { id: user.id, email: user.email, role },
    });
  }

  return profile;
}

export async function requireAuth() {
  const user = await getAuthUser();
  if (!user) redirect("/auth/login");
  return user;
}

export async function requireAdmin() {
  const profile = await getProfile();
  if (!profile) redirect("/auth/login");
  if (profile.role !== "ADMIN") redirect("/unauthorized");
  return profile;
}

export async function requireWaiter() {
  const profile = await getProfile();
  if (!profile) redirect("/auth/login");
  if (profile.role !== "WAITER" && profile.role !== "ADMIN") redirect("/unauthorized");
  return profile;
}

export async function requireChef() {
  const profile = await getProfile();
  if (!profile) redirect("/auth/login");
  if (profile.role !== "CHEF" && profile.role !== "ADMIN") redirect("/unauthorized");
  return profile;
}

export async function getCurrentWaiter() {
  const profile = await requireWaiter();
  const waiter = await prisma.waiter.findUnique({
    where: { profileId: profile.id },
    include: { assignments: { include: { table: true } } },
  });
  if (!waiter) {
    // Waiter pode ter sido criado manualmente — redirecionar com mensagem clara
    redirect("/unauthorized");
  }
  return waiter;
}

export async function getCurrentChef() {
  const profile = await requireChef();
  const chef = await prisma.chef.findUnique({
    where: { profileId: profile.id },
  });
  if (!chef) redirect("/unauthorized");
  return chef;
}

export async function upsertProfile(userId: string, email: string, role: Role = "WAITER") {
  return prisma.profile.upsert({
    where: { id: userId },
    update: {},
    create: { id: userId, email, role },
  });
}