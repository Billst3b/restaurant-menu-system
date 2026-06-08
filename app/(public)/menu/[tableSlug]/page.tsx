// =============================================================================
// app/(public)/menu/[tableSlug]/page.tsx
// Fix: hydration error em iPhones + tipos correctos para subsMap
// =============================================================================

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MenuClient } from "./menu-client";

interface Props {
  params: { tableSlug: string };
}

// ─── Tipo serializado (sem Decimal do Prisma) ─────────────────────────────────
// Definir aqui para não conflituar com os tipos Prisma no client

export type SerializedSubstitution = {
  id: string;
  menuItemId: string;
  ingredientId: string;
  substituteId: string;
  extraCost: number; // número puro, não Decimal
  ingredient: { id: string; name: string; emoji: string | null };
  substitute: { id: string; name: string; emoji: string | null };
};

async function getMenuData(tableSlug: string) {
  const table = await prisma.table.findUnique({
    where: { slug: tableSlug, isActive: true },
    include: {
      restaurant: true,
      assignments: {
        include: {
          waiter: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  });

  if (!table) return null;

  const categories = await prisma.menuCategory.findMany({
    where: { restaurantId: table.restaurantId, isActive: true },
    orderBy: { position: "asc" },
    include: {
      items: {
        where: { isActive: true },
        orderBy: { position: "asc" },
        include: {
          stock: true,
          ingredients: {
            include: { ingredient: true },
          },
        },
      },
    },
  });

  // Serializar Decimals → number puro (evita hydration mismatch)
  const categoriesSerialized = categories.map((category) => ({
    ...category,
    items: category.items.map((item) => ({
      ...item,
      price: Number(item.price), // Decimal → number
      stock: item.stock
        ? { ...item.stock }
        : null,
      ingredients: item.ingredients.map((ing) => ({ ...ing })),
    })),
  }));

  // Carregar substituições em batch
  const itemIds = categories.flatMap((c) => c.items.map((i) => i.id));
  const substitutions = await prisma.substitutionOption.findMany({
    where: { menuItemId: { in: itemIds } },
    include: { ingredient: true, substitute: true },
  });

  // Serializar: extraCost Decimal → number
  const substitutionsSerialized: SerializedSubstitution[] = substitutions.map((sub) => ({
    id: sub.id,
    menuItemId: sub.menuItemId,
    ingredientId: sub.ingredientId,
    substituteId: sub.substituteId,
    extraCost: Number(sub.extraCost), // Decimal → number
    ingredient: {
      id: sub.ingredient.id,
      name: sub.ingredient.name,
      emoji: sub.ingredient.emoji,
    },
    substitute: {
      id: sub.substitute.id,
      name: sub.substitute.name,
      emoji: sub.substitute.emoji,
    },
  }));

  // Agrupar por itemId+ingredientId
  const subsMap: Record<string, SerializedSubstitution[]> = {};
  for (const sub of substitutionsSerialized) {
    const key = `${sub.menuItemId}:${sub.ingredientId}`;
    subsMap[key] = [...(subsMap[key] ?? []), sub];
  }

  return { table, categories: categoriesSerialized, subsMap };
}

export default async function MenuPage({ params }: Props) {
  const data = await getMenuData(params.tableSlug);

  if (!data) notFound();

  const { table, categories, subsMap } = data;
  const assignedWaiter = table.assignments[0]?.waiter ?? null;

  return (
    <MenuClient
      table={table}
      restaurant={table.restaurant}
      categories={categories as any}
      subsMap={subsMap}
      assignedWaiter={assignedWaiter}
    />
  );
}

export const revalidate = 60;