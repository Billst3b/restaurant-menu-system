// app/(admin)/admin/chefs/page.tsx
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminChefsClient } from "./admin-chefs-client";

export default async function AdminChefsPage() {
  await requireAdmin();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return <p className="p-8">Configure o restaurante primeiro</p>;

  const chefs = await prisma.chef.findMany({
    where: { restaurantId: restaurant.id },
    include: {
      profile: { select: { email: true } },
      orders: {
        where: { status: "DELIVERED" },
        select: { id: true },
      },
    },
  });

  const chefsWithStats = chefs.map((chef) => ({
    id: chef.id,
    name: chef.name,
    avatarUrl: chef.avatarUrl,
    phone: null, // Adicionar campo phone (podes buscar do profile se existir)
    isActive: chef.isActive,
    profile: { email: chef.profile.email },
    totalOrdersPrepared: chef.orders.length,
  }));

  return <AdminChefsClient restaurant={restaurant} chefs={chefsWithStats} />;
}