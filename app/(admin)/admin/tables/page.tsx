// =============================================================================
// app/(admin)/admin/tables/page.tsx
// Gestão de mesas + geração de QR codes
// =============================================================================

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminTablesClient } from "./admin-tables-client";

export default async function AdminTablesPage() {
  await requireAdmin();

  // Obter o restaurante (single-tenant)
  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return <p className="p-8 text-gray-600">Configure o restaurante primeiro.</p>;

  const tables = await prisma.table.findMany({
    where: { restaurantId: restaurant.id },
    orderBy: { number: "asc" },
    include: {
      assignments: {
        include: { waiter: { select: { name: true } } },
      },
      _count: {
        select: { orders: true },
      },
    },
  });

  const waiters = await prisma.waiter.findMany({
    where: { restaurantId: restaurant.id, isActive: true },
    select: { id: true, name: true },
  });

  return (
    <AdminTablesClient
      restaurant={restaurant}
      tables={tables}
      waiters={waiters}
      baseUrl={process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}
    />
  );
}