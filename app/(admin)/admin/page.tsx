import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export default async function AdminDashboardPage() {
  await requireAdmin();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) {
    return (
      <div className="p-8 text-center">
        <p>Configure o restaurante primeiro</p>
      </div>
    );
  }

  // Leaderboard de garçons por entregas
  const waiters = await prisma.waiter.findMany({
    where: { restaurantId: restaurant.id, isActive: true },
    include: {
      orders: {
        where: { status: "DELIVERED" },
      },
    },
  });

  const leaderboard = waiters
    .map((w) => ({ id: w.id, name: w.name, deliveries: w.orders.length }))
    .sort((a, b) => b.deliveries - a.deliveries)
    .slice(0, 10);

  // Pratos mais pedidos
  const topItems = await prisma.orderItem.groupBy({
    by: ["menuItemId"],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 10,
  });

  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: topItems.map((t) => t.menuItemId) } },
  });

  const topItemsWithNames = topItems.map((item) => ({
    name: menuItems.find((m) => m.id === item.menuItemId)?.name || "Desconhecido",
    total: item._sum.quantity || 0,
  }));

  const [totalOrders, totalDelivered, totalChefs] = await Promise.all([
    prisma.order.count({ where: { restaurantId: restaurant.id } }),
    prisma.order.count({ where: { restaurantId: restaurant.id, status: "DELIVERED" } }),
    prisma.chef.count({ where: { restaurantId: restaurant.id, isActive: true } }),
  ]);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="font-serif text-2xl mb-6">Dashboard Admin</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <div className="bg-gray-50 border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-blue-500">{totalOrders}</p>
          <p className="text-xs text-gray-600">Total Pedidos</p>
        </div>
        <div className="bg-gray-50 border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-green-500">{totalDelivered}</p>
          <p className="text-xs text-gray-600">Entregues</p>
        </div>
        <div className="bg-gray-50 border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-purple-500">{leaderboard.length}</p>
          <p className="text-xs text-gray-600">Garçons activos</p>
        </div>
        <div className="bg-gray-50 border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-orange-500">{totalChefs}</p>
          <p className="text-xs text-gray-600">Chefs</p>
        </div>
      </div>

      <div className="bg-gray-50 border rounded-2xl p-5 mb-6">
        <h2 className="font-semibold mb-3">🏆 Garçons com mais entregas</h2>
        {leaderboard.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma entrega registada</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((w, i) => (
              <div key={w.id} className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold w-8">
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`}
                  </span>
                  <span>{w.name}</span>
                </div>
                <span className="font-bold text-blue-500">{w.deliveries} entregas</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-gray-50 border rounded-2xl p-5">
        <h2 className="font-semibold mb-3">🍽️ Pratos mais pedidos</h2>
        {topItemsWithNames.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum pedido ainda</p>
        ) : (
          <div className="space-y-2">
            {topItemsWithNames.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between border-b pb-2">
                <span className="text-sm font-bold w-8">{i + 1}º</span>
                <span>{item.name}</span>
                <span className="font-bold text-green-500">{item.total} unidades</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}