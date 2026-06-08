// app/(waiter)/dashboard/waiter-dashboard-client.tsx
"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { deliverOrder } from "./actions";

interface Order {
  id: string;
  status: "READY" | "DELIVERED";
  table: { number: number };
  items: Array<{
    id: string;
    quantity: number;
    menuItem: { name: string; price: number };
    customizations: Array<{ ingredient: { name: string }; type: string }>;
    notes: string | null;
  }>;
  totalAmount: number;
  createdAt: string; // string
}

interface Props {
  waiter: { id: string; name: string };
  initialOrders: Order[];
}

export function WaiterDashboardClient({ waiter, initialOrders }: Props) {
  const supabase = getSupabaseClient();
  const [orders, setOrders] = useState(initialOrders);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("waiter-orders")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (payload) => {
        const updated = payload.new as Order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase]);

  async function handleDeliver(orderId: string) {
    setDeliveringId(orderId);
    const res = await deliverOrder(orderId);
    if (res.error) alert(res.error);
    setDeliveringId(null);
  }

  const readyOrders = orders.filter((o) => o.status === "READY");
  const deliveredOrders = orders.filter((o) => o.status === "DELIVERED");

  return (
    <div className="min-h-screen bg-gray-100 pb-20">
      <header className="sticky top-0 bg-white border-b px-4 py-3">
        <h1 className="font-serif text-xl">👨‍🍳 Painel do Garçom</h1>
        <p className="text-xs text-gray-500">Olá, {waiter.name}</p>
      </header>

      <div className="p-4">
        <div className="flex gap-3 mb-6">
          <div className="bg-green-100 rounded-xl px-4 py-2 text-center flex-1">
            <p className="text-2xl font-bold text-green-600">{readyOrders.length}</p>
            <p className="text-xs">Prontos para entregar</p>
          </div>
          <div className="bg-gray-100 rounded-xl px-4 py-2 text-center flex-1">
            <p className="text-2xl font-bold text-gray-600">{deliveredOrders.length}</p>
            <p className="text-xs">Entregues hoje</p>
          </div>
        </div>

        {readyOrders.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold mb-2">✅ Prontos para entregar</h2>
            <div className="space-y-3">
              {readyOrders.map((order) => (
                <div key={order.id} className="bg-white border rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b">
                    <p className="font-bold text-lg">Mesa {order.table.number}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleTimeString("pt-PT")}
                    </p>
                  </div>
                  <div className="p-4 space-y-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.quantity}× {item.menuItem.name}</span>
                        <span className="text-blue-500">{(item.menuItem.price * item.quantity).toFixed(2)} MT</span>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-3 border-t">
                    <button
                      onClick={() => handleDeliver(order.id)}
                      disabled={deliveringId === order.id}
                      className="w-full bg-green-500 text-white font-bold py-3 rounded-xl"
                    >
                      {deliveringId === order.id ? "..." : "✅ Entregar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {deliveredOrders.length > 0 && (
          <div>
            <h2 className="font-semibold mb-2">📦 Já entregues</h2>
            <div className="space-y-2">
              {deliveredOrders.map((order) => (
                <div key={order.id} className="bg-gray-50 border rounded-xl p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium">Mesa {order.table.number}</p>
                    <p className="text-xs text-gray-500">{order.items.length} itens</p>
                  </div>
                  <span className="text-xs text-green-600">✓ Entregue</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {readyOrders.length === 0 && deliveredOrders.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-2">🍽️</p>
            <p>Nenhum pedido pronto para entregar</p>
          </div>
        )}
      </div>
    </div>
  );
}