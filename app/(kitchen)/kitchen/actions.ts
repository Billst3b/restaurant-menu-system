"use server";

import { prisma } from "@/lib/prisma";
import { requireChef } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { OrderStatus } from "@prisma/client";

export async function updateOrderStatusKitchen(
  orderId: string,
  status: OrderStatus
): Promise<{ success?: boolean; error?: string }> {
  try {
    const profile = await requireChef();

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return { error: "Pedido não encontrado" };

    if (status !== "PREPARING" && status !== "READY") {
      return { error: "Ação não permitida para chef" };
    }

    if (status === "READY" && order.status !== "PREPARING") {
      return { error: "Pedido precisa estar em preparação primeiro" };
    }

    const chef = await prisma.chef.findUnique({ where: { profileId: profile.id } });

    await prisma.order.update({
      where: { id: orderId },
      data: { status, chefId: chef?.id },
    });

    revalidatePath("/kitchen");
    return { success: true };
  } catch (error) {
    console.error("[updateOrderStatusKitchen]", error);
    return { error: "Erro ao actualizar pedido" };
  }
}