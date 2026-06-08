"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createChefWithPassword(formData: FormData) {
  await requireAdmin();

  const email = formData.get("email") as string;
  const name = formData.get("name") as string;
  const password = formData.get("password") as string;
  const phone = formData.get("phone") as string | null;

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return { error: "Restaurante não configurado" };

  const supabase = createAdminClient();

  const { data: userData, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "CHEF", name },
  });

  if (createError) return { error: createError.message };

  await prisma.profile.create({
    data: { id: userData.user.id, email, role: "CHEF" },
  });

  await prisma.chef.create({
    data: { profileId: userData.user.id, restaurantId: restaurant.id, name, phone: phone || null },
  });

  revalidatePath("/admin/chefs");
  return { success: true };
}

export async function updateChef(id: string, data: { name?: string; phone?: string; isActive?: boolean }) {
  await requireAdmin();
  await prisma.chef.update({ where: { id }, data });
  revalidatePath("/admin/chefs");
}

export async function deleteChef(id: string) {
  await requireAdmin();
  await prisma.chef.update({ where: { id }, data: { isActive: false } });
  revalidatePath("/admin/chefs");
}