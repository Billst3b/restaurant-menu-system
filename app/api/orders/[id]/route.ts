// app/api/orders/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireChef } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  await requireChef();

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      table: true,
      items: {
        include: {
          menuItem: { select: { name: true, price: true } },
          customizations: { include: { ingredient: { select: { name: true } } } },
        },
      },
    },
  });

  if (!order) return NextResponse.json(null, { status: 404 });

  const serialized = {
    id: order.id,
    status: order.status,
    table: { number: order.table.number },
    items: order.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      notes: item.notes,
      menuItem: {
        name: item.menuItem.name,
        price: Number(item.menuItem.price),
      },
      customizations: item.customizations.map((c) => ({
        ingredient: { name: c.ingredient.name },
        type: c.type,
      })),
    })),
    notes: order.notes,
    totalAmount: Number(order.totalAmount),
    createdAt: order.createdAt.toISOString(),
  };

  return NextResponse.json(serialized);
}