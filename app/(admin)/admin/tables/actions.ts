"use server";
// =============================================================================
// app/(admin)/admin/tables/actions.ts
// =============================================================================

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function createTable(data: {
  restaurantId: string;
  number: number;
  slug: string;
}) {
  await requireAdmin();
  // Garantir slug único
  const slugBase = data.slug;
  let slug = slugBase;
  let i = 1;
  while (await prisma.table.findUnique({ where: { slug } })) {
    slug = `${slugBase}-${i++}`;
  }
  await prisma.table.create({ data: { ...data, slug } });
  revalidatePath("/admin/tables");
}

export async function deleteTable(id: string) {
  await requireAdmin();
  await prisma.table.delete({ where: { id } });
  revalidatePath("/admin/tables");
}

export async function toggleTableActive(id: string, isActive: boolean) {
  await requireAdmin();
  await prisma.table.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/tables");
}

export async function assignWaiterToTable(data: {
  tableId: string;
  waiterId: string;
}) {
  await requireAdmin();
  // Remover atribuição anterior para esta mesa
  await prisma.waiterTableAssignment.deleteMany({
    where: { tableId: data.tableId },
  });
  // Criar nova atribuição
  await prisma.waiterTableAssignment.create({ data });
  revalidatePath("/admin/tables");
}