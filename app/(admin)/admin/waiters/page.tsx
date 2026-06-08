// app/(admin)/admin/waiters/page.tsx
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminWaitersClient } from "./admin-waiters-client";

export default async function AdminWaitersPage() {
  await requireAdmin();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return null;

  const waiters = await prisma.waiter.findMany({
    where: { restaurantId: restaurant.id },
    include: {
      profile: { select: { email: true } },
      assignments: { include: { table: { select: { number: true } } } },
      orders: {
        where: { status: "DELIVERED" },
        select: {
          tableId: true,
          createdAt: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const waitersWithStats = waiters.map((w) => {
    const uniqueTablesServed = new Set(w.orders.map((o) => o.tableId));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ordersToday = w.orders.filter(
      (o) => new Date(o.createdAt) >= today
    ).length;

    return {
      ...w,
      tablesServedCount: uniqueTablesServed.size,
      totalOrdersDelivered: w.orders.length,
      ordersToday,
    };
  });

  return (
    <AdminWaitersClient
      restaurant={restaurant}
      waiters={waitersWithStats}
    />
  );
}