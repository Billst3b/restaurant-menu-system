"use server";
// =============================================================================
// app/(admin)/admin/menu/actions.ts
// Fix: upload de imagem ao criar E actualizar item do menu
// =============================================================================

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const REVALIDATE = () => revalidatePath("/admin/menu");

// ─── CATEGORIAS ───────────────────────────────────────────────────────────────

export async function createCategory(data: {
  restaurantId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  position: number;
}) {
  await requireAdmin();
  await prisma.menuCategory.create({ data });
  REVALIDATE();
}

export async function updateCategory(
  id: string,
  data: {
    name?: string;
    description?: string;
    imageUrl?: string;
    isActive?: boolean;
    position?: number;
  }
) {
  await requireAdmin();
  await prisma.menuCategory.update({ where: { id }, data });
  REVALIDATE();
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await prisma.menuCategory.delete({ where: { id } });
  REVALIDATE();
}

// ─── ITENS DO CARDÁPIO ────────────────────────────────────────────────────────

export async function createMenuItem(formData: FormData) {
  await requireAdmin();

  const name        = formData.get("name") as string;
  const description = formData.get("description") as string | null;
  const price       = parseFloat(formData.get("price") as string);
  const categoryId  = formData.get("categoryId") as string;
  const position    = parseInt(formData.get("position") as string) || 0;
  const imageFile   = formData.get("image") as File | null;

  // Flags dietéticas
  const containsPork    = formData.get("containsPork") === "on";
  const containsGluten  = formData.get("containsGluten") === "on";
  const containsDairy   = formData.get("containsDairy") === "on";
  const containsSeafood = formData.get("containsSeafood") === "on";
  const containsNuts    = formData.get("containsNuts") === "on";
  const isVegetarian    = formData.get("isVegetarian") === "on";
  const isVegan         = formData.get("isVegan") === "on";
  const isSpicy         = formData.get("isSpicy") === "on";
  const trackStock      = formData.get("trackStock") === "on";
  const stockQty        = parseInt(formData.get("stockQty") as string) || 0;

  // Upload de imagem para Supabase Storage
  let imageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const supabase = createAdminClient();
    const ext = imageFile.name.split(".").pop();
    const path = `menu-items/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("profile-images")
      .upload(path, imageFile, {
        contentType: imageFile.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[createMenuItem] upload error:", uploadError);
      // Continua sem imagem mas não falha
    } else {
      const { data: urlData } = supabase.storage
        .from("profile-images")
        .getPublicUrl(path);
      imageUrl = urlData.publicUrl;
    }
  }

  // Ingredientes seleccionados
  const ingredientIds = formData.getAll("ingredientIds") as string[];
  const removableIds  = new Set(formData.getAll("removableIds") as string[]);

  await prisma.$transaction(async (tx) => {
    // Criar item
    const item = await tx.menuItem.create({
      data: {
        categoryId, name, description, price, imageUrl, position,
        containsPork, containsGluten, containsDairy, containsSeafood,
        containsNuts, isVegetarian, isVegan, isSpicy,
      },
    });

    // Ingredientes
    for (const ingId of ingredientIds) {
      await tx.menuItemIngredient.create({
        data: {
          menuItemId: item.id,
          ingredientId: ingId,
          isRemovable: removableIds.has(ingId),
        },
      });
    }

    // Stock
    await tx.stock.create({
      data: { menuItemId: item.id, quantity: stockQty, trackStock },
    });
  });

  REVALIDATE();
}

// Fix: updateMenuItem aceita FormData para suportar upload de nova imagem
export async function updateMenuItem(id: string, formData: FormData) {
  await requireAdmin();

  const name          = formData.get("name") as string;
  const description   = formData.get("description") as string | null;
  const price         = parseFloat(formData.get("price") as string);
  const position      = parseInt(formData.get("position") as string) || 0;
  const imageFile     = formData.get("image") as File | null;
  const containsPork    = formData.get("containsPork") === "on";
  const containsGluten  = formData.get("containsGluten") === "on";
  const containsDairy   = formData.get("containsDairy") === "on";
  const containsSeafood = formData.get("containsSeafood") === "on";
  const containsNuts    = formData.get("containsNuts") === "on";
  const isVegetarian    = formData.get("isVegetarian") === "on";
  const isVegan         = formData.get("isVegan") === "on";
  const isSpicy         = formData.get("isSpicy") === "on";

  // Upload nova imagem se fornecida
  let imageUrl: string | undefined = undefined;
  if (imageFile && imageFile.size > 0) {
    const supabase = createAdminClient();

    // Remover imagem antiga
    const existing = await prisma.menuItem.findUnique({ where: { id }, select: { imageUrl: true } });
    if (existing?.imageUrl) {
      const oldPath = existing.imageUrl.split("/profile-images/")[1];
      if (oldPath) {
        await supabase.storage.from("profile-images").remove([oldPath]);
      }
    }

    const ext = imageFile.name.split(".").pop();
    const path = `menu-items/${id}-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("profile-images")
      .upload(path, imageFile, {
        contentType: imageFile.type,
        upsert: true,
      });

    if (!uploadError) {
      const { data: urlData } = supabase.storage
        .from("profile-images")
        .getPublicUrl(path);
      imageUrl = urlData.publicUrl;
    }
  }

  // Actualizar stock se fornecido
  const stockQty = formData.get("stockQty");
  if (stockQty !== null && stockQty !== "") {
    const qty = parseInt(stockQty as string) || 0;
    await prisma.stock.upsert({
      where: { menuItemId: id },
      update: { quantity: qty },
      create: { menuItemId: id, quantity: qty, trackStock: true },
    });
  }

  await prisma.menuItem.update({
    where: { id },
    data: {
      name,
      description,
      price,
      position,
      containsPork,
      containsGluten,
      containsDairy,
      containsSeafood,
      containsNuts,
      isVegetarian,
      isVegan,
      isSpicy,
      // Só actualiza imageUrl se foi enviada uma nova imagem
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    },
  });

  REVALIDATE();
}

export async function deleteMenuItem(id: string) {
  await requireAdmin();

  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) return;

  // Verificar se tem pedidos associados (foreign key constraint)
  const orderItemsCount = await prisma.orderItem.count({
    where: { menuItemId: id },
  });

  if (orderItemsCount > 0) {
    // Soft delete — marcar como inactivo para preservar histórico de pedidos
    await prisma.menuItem.update({
      where: { id },
      data: { isActive: false },
    });
  } else {
    // Hard delete — sem pedidos, pode apagar completamente
    if (item.imageUrl) {
      const supabase = createAdminClient();
      // Extrair path relativo da URL (suporta qualquer bucket)
      const match = item.imageUrl.match(/\/object\/public\/[^/]+\/(.+)/);
      if (match?.[1]) {
        await supabase.storage.from("project-files").remove([match[1]]);
      }
    }
    await prisma.menuItem.delete({ where: { id } });
  }

  REVALIDATE();
}

// ─── STOCK ───────────────────────────────────────────────────────────────────

export async function updateStock(menuItemId: string, quantity: number) {
  await requireAdmin();
  await prisma.stock.upsert({
    where: { menuItemId },
    update: { quantity },
    create: { menuItemId, quantity, trackStock: true },
  });
  REVALIDATE();
  revalidatePath(`/menu`);
}

// ─── INGREDIENTES ─────────────────────────────────────────────────────────────

export async function createIngredient(data: { name: string; imageUrl?: string }) {
  await requireAdmin();
  await prisma.ingredient.upsert({
    where: { name: data.name },
    update: {},
    create: data,
  });
  REVALIDATE();
}

// ─── SUBSTITUIÇÕES ────────────────────────────────────────────────────────────

export async function upsertSubstitution(data: {
  menuItemId: string;
  ingredientId: string;
  substituteId: string;
  extraCost?: number;
}) {
  await requireAdmin();
  await prisma.substitutionOption.create({
    data: { ...data, extraCost: data.extraCost ?? 0 },
  });
  REVALIDATE();
}

export async function deleteSubstitution(id: string) {
  await requireAdmin();
  await prisma.substitutionOption.delete({ where: { id } });
  REVALIDATE();
}