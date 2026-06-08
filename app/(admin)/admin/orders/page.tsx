import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export default async function AdminOrdersPage() {
  await requireAdmin();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return null;

  const orders = await prisma.order.findMany({
    where: { restaurantId: restaurant.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      table: true,
      waiter: { select: { name: true } },
      items: {
        include: { menuItem: { select: { name: true } } },
      },
    },
  });

  const STATUS_COLOR: Record<string, string> = {
    PENDING:   "text-orange-600 bg-orange-100 border-orange-300",
    ACCEPTED:  "text-blue-600 bg-blue-100 border-blue-300",
    PREPARING: "text-blue-600 bg-blue-100 border-blue-300",
    READY:     "text-yellow-600 bg-yellow-100 border-yellow-300",
    DELIVERED: "text-green-600 bg-green-100 border-green-300",
    CANCELLED: "text-red-600 bg-red-100 border-red-300",
  };

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <h1 className="font-serif text-2xl text-gray-800 mb-6">Todos os Pedidos</h1>

      <div className="flex flex-col gap-3">
        {orders.map((order) => (
          <div
            key={order.id}
            className="bg-gray-50 border border-gray-200 rounded-2xl p-4"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="font-serif text-lg text-gray-800">Mesa {order.table.number}</p>
                <p className="text-xs text-gray-600">
                  {new Date(order.createdAt).toLocaleString("pt-PT")}
                  {order.waiter && ` · ${order.waiter.name}`}
                </p>
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${STATUS_COLOR[order.status]}`}>
                  {order.status}
                </span>
                <p className="text-sm font-bold text-blue-500 mt-1">
                  {Number(order.totalAmount).toFixed(2)} MT
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-600">
              {order.items.map((item) => (
                <span key={item.id} className="mr-2">
                  {item.quantity}× {item.menuItem.name}
                </span>
              ))}
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <p className="text-center text-gray-600 text-sm py-10">Nenhum pedido ainda</p>
        )}
      </div>
    </div>
  );
}