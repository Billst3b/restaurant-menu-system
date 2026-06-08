// app/(kitchen)/kitchen/page.tsx
import { requireChef } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { KitchenClient } from "./kitchen-client";

export default async function KitchenPage() {
  await requireChef();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return <p className="p-8">Configure o restaurante primeiro</p>;

  const orders = await prisma.order.findMany({
    where: {
      restaurantId: restaurant.id,
      status: { in: ["PENDING", "PREPARING", "READY"] },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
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

  // Serializar para JSON-safe
  const ordersSerialized = orders
    .filter((order) => order.status === "PENDING" || order.status === "PREPARING" || order.status === "READY")
    .map((order) => ({
      id: order.id,
      status: order.status as "PENDING" | "PREPARING" | "READY",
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
      createdAt: order.createdAt.toISOString(), // Date → string
    }));

  return <KitchenClient initialOrders={ordersSerialized} />;
}