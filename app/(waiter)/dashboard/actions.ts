"use server";

import { prisma } from "@/lib/prisma";
import { requireWaiter } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function deliverOrder(orderId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    const profile = await requireWaiter();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { table: { include: { assignments: true } } },
    });

    if (!order) return { error: "Pedido não encontrado" };
    if (order.status !== "READY") return { error: "Pedido ainda não está pronto" };

    if (profile.role !== "ADMIN") {
      const waiter = await prisma.waiter.findUnique({
        where: { profileId: profile.id },
        include: { assignments: true },
      });
      if (waiter && waiter.assignments.length > 0) {
        const assignedTableIds = waiter.assignments.map((a) => a.tableId);
        if (!assignedTableIds.includes(order.tableId)) {
          return { error: "Sem permissão para esta mesa" };
        }
      }
    }

    const waiter = await prisma.waiter.findUnique({ where: { profileId: profile.id } });

    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "DELIVERED",
        deliveredAt: new Date(),
        waiterId: waiter?.id,
      },
    });

    revalidatePath("/waiter/dashboard");
    return { success: true };
  } catch (error) {
    console.error("[deliverOrder]", error);
    return { error: "Erro ao entregar pedido" };
  }
}