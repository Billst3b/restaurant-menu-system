"use server";
// =============================================================================
// app/(admin)/admin/waiters/actions.ts
// CRUD de garçoms — criar com password OU convidar por email
// =============================================================================

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ─── Criar garçom com password (acesso imediato, sem convite por email) ────────

export async function createWaiterWithPassword(formData: FormData) {
  await requireAdmin();

  const email     = formData.get("email") as string;
  const name      = formData.get("name") as string;
  const password  = formData.get("password") as string;
  const phone     = formData.get("phone") as string | null;
  const imageFile = formData.get("avatar") as File | null;

  if (!email || !name || !password) {
    return { error: "Email, nome e password são obrigatórios" };
  }
  if (password.length < 8) {
    return { error: "A password deve ter pelo menos 8 caracteres" };
  }

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return { error: "Restaurante não configurado" };

  const supabase = createAdminClient();

  // 1. Criar utilizador Supabase Auth com password definida
  const { data: userData, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // confirmar email imediatamente sem verificação
    user_metadata: { role: "WAITER", name },
  });

  if (createError) {
    console.error("[createWaiterWithPassword]", createError);
    if (createError.message.includes("already registered")) {
      return { error: "Este email já está registado" };
    }
    return { error: createError.message };
  }

  const userId = userData.user.id;

  // 2. Upload avatar se existir
  let avatarUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const ext = imageFile.name.split(".").pop();
    const path = `avatars/${userId}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("profile-images")
      .upload(path, imageFile, { contentType: imageFile.type, upsert: true });

    if (!uploadErr) {
      avatarUrl = supabase.storage.from("profile-images").getPublicUrl(path).data.publicUrl;
    }
  }

  // 3. Criar Profile
  await prisma.profile.create({
    data: { id: userId, email, role: "WAITER" },
  });

  // 4. Criar Waiter
  await prisma.waiter.create({
    data: {
      profileId: userId,
      restaurantId: restaurant.id,
      name,
      phone: phone || null,
      avatarUrl,
    },
  });

  revalidatePath("/admin/waiters");
  return { success: true };
}

// ─── Convidar garçom por email (cria conta Supabase + Profile + Waiter) ───────

export async function inviteWaiter(formData: FormData) {
  await requireAdmin();

  const email     = formData.get("email") as string;
  const name      = formData.get("name") as string;
  const phone     = formData.get("phone") as string | null;
  const imageFile = formData.get("avatar") as File | null;

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return { error: "Restaurante não configurado" };

  const supabase = createAdminClient();

  // 1. Convidar utilizador via Supabase Auth (envia email de convite)
  const { data: inviteData, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(
    email,
    { data: { role: "WAITER", name } }
  );

  if (inviteError) {
    console.error("[inviteWaiter]", inviteError);
    return { error: inviteError.message };
  }

  const userId = inviteData.user.id;

  // 2. Upload avatar se existir
  let avatarUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const ext = imageFile.name.split(".").pop();
    const path = `avatars/${userId}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("profile-images")
      .upload(path, imageFile, { contentType: imageFile.type, upsert: true });

    if (!uploadErr) {
      avatarUrl = supabase.storage.from("profile-images").getPublicUrl(path).data.publicUrl;
    }
  }

  // 3. Criar Profile
  await prisma.profile.create({
    data: { id: userId, email, role: "WAITER" },
  });

  // 4. Criar Waiter
  await prisma.waiter.create({
    data: {
      profileId: userId,
      restaurantId: restaurant.id,
      name,
      phone: phone || null,
      avatarUrl,
    },
  });

  revalidatePath("/admin/waiters");
  return { success: true };
}

// ─── Actualizar garçom ────────────────────────────────────────────────────────

export async function updateWaiter(
  id: string,
  data: { name?: string; phone?: string; isActive?: boolean }
) {
  await requireAdmin();
  await prisma.waiter.update({ where: { id }, data });
  revalidatePath("/admin/waiters");
}

// ─── Remover garçom ───────────────────────────────────────────────────────────

export async function deleteWaiter(id: string) {
  await requireAdmin();

  const waiter = await prisma.waiter.findUnique({
    where: { id },
    include: { profile: true },
  });
  if (!waiter) return { error: "Garçom não encontrado" };

  const supabase = createAdminClient();

  // Desactivar conta Supabase Auth (soft ban)
  await supabase.auth.admin.updateUserById(waiter.profileId, {
    ban_duration: "876600h", // ~100 anos
  });

  // Marcar como inactivo (soft delete)
  await prisma.waiter.update({ where: { id }, data: { isActive: false } });

  revalidatePath("/admin/waiters");
  return { success: true };
}