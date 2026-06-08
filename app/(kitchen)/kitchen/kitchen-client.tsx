// app/(kitchen)/kitchen/kitchen-client.tsx
"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { updateOrderStatusKitchen } from "./actions";

interface Order {
  id: string;
  status: "PENDING" | "PREPARING" | "READY";
  table: { number: number };
  items: Array<{
    id: string;
    quantity: number;
    menuItem: { name: string };
    customizations: Array<{ ingredient: { name: string }; type: string }>;
    notes: string | null;
  }>;
  notes: string | null;
  totalAmount: number;
  createdAt: string; // agora é string
}

interface Props {
  initialOrders: Order[];
}

const STATUS_CONFIG = {
  PENDING: { label: "🕐 Pendente", color: "border-orange-300 bg-orange-50", next: "PREPARING", nextLabel: "Iniciar preparo" },
  PREPARING: { label: "🍳 Em preparo", color: "border-blue-300 bg-blue-50", next: "READY", nextLabel: "Pronto para entregar" },
  READY: { label: "✅ Pronto", color: "border-green-300 bg-green-50", next: null, nextLabel: "" },
};

export function KitchenClient({ initialOrders }: Props) {
  const supabase = getSupabaseClient();
  const [orders, setOrders] = useState(initialOrders);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("kitchen-orders")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, async (payload) => {
        const newOrder = payload.new as any;
        // Buscar o pedido completo com relações
        const res = await fetch(`/api/orders/${newOrder.id}`);
        if (res.ok) {
          const fullOrder = await res.json();
          setOrders((prev) => [fullOrder, ...prev]);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (payload) => {
        const updated = payload.new as Order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase]);

  async function handleUpdate(orderId: string, newStatus: string) {
    setUpdatingId(orderId);
    const res = await updateOrderStatusKitchen(orderId, newStatus as any);
    if (res.error) alert(res.error);
    setUpdatingId(null);
  }

  const pendingOrders = orders.filter((o) => o.status === "PENDING");
  const preparingOrders = orders.filter((o) => o.status === "PREPARING");
  const readyOrders = orders.filter((o) => o.status === "READY");

  function OrderCard({ order }: { order: Order }) {
    const cfg = STATUS_CONFIG[order.status];
    return (
      <div className={`bg-white border rounded-2xl overflow-hidden ${cfg.color}`}>
        <div className="flex justify-between items-center px-4 py-3 border-b">
          <div>
            <p className="font-bold text-lg">Mesa {order.table.number}</p>
            <p className="text-xs text-gray-500">
              {new Date(order.createdAt).toLocaleTimeString("pt-PT")}
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/80">{cfg.label}</span>
        </div>

        <div className="p-4 space-y-2">
          {order.items.map((item) => (
            <div key={item.id} className="border-b last:border-0 pb-2">
              <div className="flex justify-between">
                <span className="font-medium">{item.quantity}× {item.menuItem.name}</span>
              </div>
              {item.customizations.map((c, i) => (
                <p key={i} className="text-xs text-orange-600 pl-4">
                  {c.type === "REMOVE" ? `Sem ${c.ingredient.name}` : `${c.ingredient.name} → substituído`}
                </p>
              ))}
              {item.notes && <p className="text-xs text-gray-500 italic pl-4">📝 {item.notes}</p>}
            </div>
          ))}
          {order.notes && (
            <div className="mt-2 p-2 bg-yellow-100 rounded-lg text-xs text-yellow-700">📋 {order.notes}</div>
          )}
        </div>

        {cfg.next && (
          <div className="px-4 py-3 border-t">
            <button
              onClick={() => handleUpdate(order.id, cfg.next!)}
              disabled={updatingId === order.id}
              className="w-full bg-blue-500 text-white font-bold py-2 rounded-xl disabled:opacity-50"
            >
              {updatingId === order.id ? "..." : cfg.nextLabel}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 bg-white border-b px-4 py-3">
        <h1 className="font-serif text-xl">👨‍🍳 Cozinha</h1>
        <p className="text-xs text-gray-500">Gestão de pedidos</p>
      </header>

      <div className="p-4">
        <div className="flex gap-3 mb-6 overflow-x-auto">
          <div className="bg-orange-100 rounded-xl px-4 py-2 text-center min-w-[100px]">
            <p className="text-2xl font-bold text-orange-600">{pendingOrders.length}</p>
            <p className="text-xs">Pendentes</p>
          </div>
          <div className="bg-blue-100 rounded-xl px-4 py-2 text-center min-w-[100px]">
            <p className="text-2xl font-bold text-blue-600">{preparingOrders.length}</p>
            <p className="text-xs">Em preparo</p>
          </div>
          <div className="bg-green-100 rounded-xl px-4 py-2 text-center min-w-[100px]">
            <p className="text-2xl font-bold text-green-600">{readyOrders.length}</p>
            <p className="text-xs">Prontos</p>
          </div>
        </div>

        {pendingOrders.map((order) => <OrderCard key={order.id} order={order} />)}
        {preparingOrders.map((order) => <OrderCard key={order.id} order={order} />)}
        {readyOrders.map((order) => <OrderCard key={order.id} order={order} />)}

        {orders.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-2">🍽️</p>
            <p>Nenhum pedido activo</p>
          </div>
        )}
      </div>
    </div>
  );
}