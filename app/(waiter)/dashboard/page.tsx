import { getCurrentWaiter } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WaiterDashboardClient } from "./waiter-dashboard-client";

export default async function WaiterDashboardPage() {
  const waiter = await getCurrentWaiter();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const orders = await prisma.order.findMany({
    where: {
      restaurantId: waiter.restaurantId,
      status: { in: ["READY", "DELIVERED"] },
      createdAt: { gte: today },
    },
    orderBy: { createdAt: "desc" },
    include: {
      table: { select: { number: true } },
      items: {
        include: {
          menuItem: { select: { name: true, price: true } },
          customizations: {
            include: { ingredient: { select: { name: true } } },
          },
        },
      },
    },
  });

  const ordersSerialized = orders.map((order) => ({
    id: order.id,
    status: order.status as "READY" | "DELIVERED",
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
    totalAmount: Number(order.totalAmount),
    createdAt: order.createdAt.toISOString(),
  }));

  return (
    <WaiterDashboardClient
      waiter={{ id: waiter.id, name: waiter.name }}
      initialOrders={ordersSerialized}
    />
  );
}