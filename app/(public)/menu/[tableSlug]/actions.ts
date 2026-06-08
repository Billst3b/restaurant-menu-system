"use server";

import { prisma } from "@/lib/prisma";
import type { CartItemCustomization } from "./menu-client";

// ─── Submeter Pedido ──────────────────────────────────────────────────────────

interface OrderItemInput {
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
  customizations: CartItemCustomization[];
}

interface SubmitOrderInput {
  tableId: string;
  restaurantId: string;
  waiterId: string | null;
  sessionId: string;
  notes?: string;
  items: OrderItemInput[];
}

export async function submitOrder(input: SubmitOrderInput): Promise<{
  orderId?: string;
  error?: string;
}> {
  try {
    const table = await prisma.table.findUnique({
      where: { id: input.tableId, isActive: true },
    });
    if (!table) return { error: "Mesa não encontrada" };

    const itemIds = input.items.map((i) => i.menuItemId);
    const menuItems = await prisma.menuItem.findMany({
      where: { id: { in: itemIds }, isActive: true },
      include: { stock: true },
    });

    for (const orderItem of input.items) {
      const mi = menuItems.find((m) => m.id === orderItem.menuItemId);
      if (!mi) return { error: `Item inválido: ${orderItem.menuItemId}` };
      if (mi.stock?.trackStock && mi.stock.quantity <= 0) {
        return { error: `"${mi.name}" está esgotado` };
      }
    }

    const totalAmount = input.items.reduce((sum, oi) => {
      const base = oi.unitPrice * oi.quantity;
      const extras = oi.customizations.reduce(
        (s, c) => s + c.extraCost * oi.quantity,
        0
      );
      return sum + base + extras;
    }, 0);

    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          restaurantId: input.restaurantId,
          tableId: input.tableId,
          waiterId: input.waiterId,
          sessionId: input.sessionId,
          notes: input.notes,
          totalAmount,
          status: "PENDING",
        },
      });

      for (const oi of input.items) {
        const orderItem = await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            menuItemId: oi.menuItemId,
            quantity: oi.quantity,
            unitPrice: oi.unitPrice,
            notes: oi.notes,
          },
        });

        for (const cust of oi.customizations) {
          await tx.orderCustomization.create({
            data: {
              orderItemId: orderItem.id,
              ingredientId: cust.ingredientId,
              substituteIngredientId: cust.substituteId ?? null,
              type: cust.type,
              extraCost: cust.extraCost,
            },
          });
        }
      }

      // Decrementar stock
      for (const oi of input.items) {
        const mi = menuItems.find((m) => m.id === oi.menuItemId);
        if (mi?.stock?.trackStock) {
          await tx.stock.update({
            where: { menuItemId: oi.menuItemId },
            data: { quantity: { decrement: oi.quantity } },
          });
        }
      }

      return newOrder;
    });

    return { orderId: order.id };
  } catch (error) {
    console.error("[submitOrder]", error);
    return { error: "Erro ao enviar pedido. Tente novamente." };
  }
}

// ─── Estado do Pedido ─────────────────────────────────────────────────────────

export async function getOrderStatus(sessionId: string) {
  const orders = await prisma.order.findMany({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      createdAt: true,
    },
  });

  return orders.map((o) => ({
    ...o,
    totalAmount: Number(o.totalAmount),
    createdAt: o.createdAt.toISOString(),
  }));
}

// ─── Submeter Avaliação ───────────────────────────────────────────────────────

interface SubmitRatingInput {
  orderId: string;
  waiterId: string;
  sessionId: string;
  overall: number;
  speed?: number;
  kindness?: number;
  accuracy?: number;
  knowledge?: number;
  comment?: string;
  positiveTags: string[];
  negativeTags: string[];
}

export async function submitRating(
  input: SubmitRatingInput
): Promise<{ success?: boolean; error?: string }> {
  try {
    // Verificar se o pedido existe e pertence a esta session
    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
    });

    if (!order) return { error: "Pedido não encontrado" };
    if (order.sessionId !== input.sessionId) return { error: "Sem permissão" };
    if (order.status !== "DELIVERED") return { error: "Pedido ainda não entregue" };

    // Evitar avaliação duplicada
    const existing = await prisma.rating.findFirst({
      where: { orderId: input.orderId },
    });
    if (existing) return { success: true }; // Silenciosamente ignorar duplicado

    await prisma.rating.create({
      data: {
        orderId: input.orderId,
        waiterId: input.waiterId,
        overall: input.overall,
        speed: input.speed ?? null,
        kindness: input.kindness ?? null,
        accuracy: input.accuracy ?? null,
        knowledge: input.knowledge ?? null,
        comment: input.comment ?? null,
        positiveTags: input.positiveTags,
        negativeTags: input.negativeTags,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("[submitRating]", error);
    return { error: "Erro ao guardar avaliação" };
  }
}