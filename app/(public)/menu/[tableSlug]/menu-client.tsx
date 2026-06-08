"use client";
// =============================================================================
// app/(public)/menu/[tableSlug]/menu-client.tsx
// Fix 1: rating aparece após pedido entregue — polling ao invés de Realtime
//         (Realtime com filtro de array não é fiável no Supabase)
// Fix 2: sessionId só lido no cliente (useEffect) — sem hydration error
// Fix 3: crypto.randomUUID com fallback para navegadores antigos
// =============================================================================

import { useEffect, useReducer, useRef, useState, useCallback } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { submitOrder, getOrderStatus } from "./actions";
import { MenuItemCard } from "./menu-item-card";
import { CartSheet } from "./cart-sheet";
import { RatingForm } from "./rating-form";
import type {
  MenuCategory,
  MenuItem,
  Table,
  Restaurant,
  Stock,
  MenuItemIngredient,
  Ingredient,
} from "@prisma/client";
import type { SerializedSubstitution } from "./page";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type IngredientWithDetails = MenuItemIngredient & {
  ingredient: Ingredient;
};

export type MenuItemFull = MenuItem & {
  price: number;
  stock: Stock | null;
  ingredients: IngredientWithDetails[];
};

export type CategoryFull = MenuCategory & { items: MenuItemFull[] };

export interface CartItemCustomization {
  ingredientId: string;
  ingredientName: string;
  type: "REMOVE" | "SUBSTITUTE";
  substituteId?: string;
  substituteName?: string;
  extraCost: number;
}

export interface CartItem {
  menuItem: MenuItemFull;
  quantity: number;
  customizations: CartItemCustomization[];
  notes?: string;
  cartKey: string;
}

export type DietFilter =
  | "containsPork"
  | "containsGluten"
  | "containsDairy"
  | "containsSeafood"
  | "containsNuts";

// ─── Função helper para gerar UUID compatível ────────────────────────────────

function generateUUID(): string {
  // Tenta usar crypto.randomUUID primeiro (navegadores modernos)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback manual para navegadores mais antigos
  // Formato: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ─── Reducer do carrinho ──────────────────────────────────────────────────────

type CartAction =
  | { type: "ADD"; item: CartItem }
  | { type: "REMOVE"; cartKey: string }
  | { type: "UPDATE_QTY"; cartKey: string; quantity: number }
  | { type: "CLEAR" };

function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "ADD":        return [...state, action.item];
    case "REMOVE":     return state.filter((i) => i.cartKey !== action.cartKey);
    case "UPDATE_QTY": return state.map((i) =>
      i.cartKey === action.cartKey ? { ...i, quantity: action.quantity } : i
    );
    case "CLEAR":      return [];
    default:           return state;
  }
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  table: Table;
  restaurant: Restaurant;
  categories: CategoryFull[];
  subsMap: Record<string, SerializedSubstitution[]>;
  assignedWaiter: { id: string; name: string; avatarUrl: string | null } | null;
}

// ─── Componente Principal ─────────────────────────────────────────────────────

export function MenuClient({
  table,
  restaurant,
  categories,
  subsMap,
  assignedWaiter,
}: Props) {
  const supabase = getSupabaseClient();

  const [stockMap, setStockMap] = useState<Record<string, number | null>>(() => {
    const map: Record<string, number | null> = {};
    for (const cat of categories) {
      for (const item of cat.items) {
        map[item.id] = item.stock?.trackStock ? item.stock.quantity : null;
      }
    }
    return map;
  });

  const [activeFilters, setActiveFilters] = useState<Set<DietFilter>>(new Set());
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [cart, dispatchCart] = useReducer(cartReducer, []);
  const [cartOpen, setCartOpen] = useState(false);

  const [orderStatus, setOrderStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [showRating, setShowRating] = useState(false);

  const sessionIdRef = useRef<string>("");
  const [sessionReady, setSessionReady] = useState(false);

  // ─── FIX: polling para detectar pedido DELIVERED ──────────────────────────
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startPolling(currentOrderId: string, sessionId: string) {
    if (pollingRef.current) clearInterval(pollingRef.current);

    pollingRef.current = setInterval(async () => {
      const allOrders = await getOrderStatus(sessionId);
      setOrders(allOrders);

      const targetOrder = allOrders.find((o: any) => o.id === currentOrderId);
      if (targetOrder?.status === "DELIVERED") {
        clearInterval(pollingRef.current!);
        pollingRef.current = null;
        setShowRating(true);
      }
    }, 5000);
  }

  function stopPolling() {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }

  // Limpar polling ao desmontar
  useEffect(() => {
    return () => stopPolling();
  }, []);

  // ─── Session init com generateUUID ─────────────────────────────────────────
  useEffect(() => {
    // Garantir que está no cliente (Next.js safety)
    if (typeof window === 'undefined') return;
    
    let sid = localStorage.getItem("qrmenu_session");
    if (!sid) {
      sid = generateUUID(); // Usando nossa função compatível
      localStorage.setItem("qrmenu_session", sid);
    }
    sessionIdRef.current = sid;
    setSessionReady(true);

    async function loadOrders() {
      const ordersData = await getOrderStatus(sid!);
      setOrders(ordersData);

      // Se há pedido activo (não entregue/cancelado), retomar polling
      const activeOrder = ordersData.find(
        (o: any) => !["DELIVERED", "CANCELLED"].includes(o.status)
      );
      if (activeOrder) {
        setOrderId(activeOrder.id);
        setOrderStatus("success");
        startPolling(activeOrder.id, sid!);
      }
    }
    loadOrders();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Realtime: stock ───────────────────────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel(`stock:restaurant:${table.restaurantId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "stock" },
        (payload) => {
          const updated = payload.new as {
            menu_item_id: string;
            quantity: number;
            track_stock: boolean;
          };
          setStockMap((prev) => ({
            ...prev,
            [updated.menu_item_id]: updated.track_stock ? updated.quantity : null,
          }));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase, table.restaurantId]);

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const toggleFilter = useCallback((filter: DietFilter) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(filter)) next.delete(filter);
      else next.add(filter);
      return next;
    });
  }, []);

  const isOutOfStock = useCallback(
    (item: MenuItemFull): boolean => {
      const qty = stockMap[item.id];
      return qty !== null && qty !== undefined && qty <= 0;
    },
    [stockMap]
  );

  const isHiddenByFilter = useCallback(
    (item: MenuItemFull): boolean => {
      for (const filter of activeFilters) {
        if (item[filter]) return true;
      }
      return false;
    },
    [activeFilters]
  );

  const cartTotal = cart.reduce((sum, ci) => {
    const base = Number(ci.menuItem.price) * ci.quantity;
    const extras = ci.customizations.reduce((s, c) => s + c.extraCost * ci.quantity, 0);
    return sum + base + extras;
  }, 0);

  const cartCount = cart.reduce((s, ci) => s + ci.quantity, 0);

  // ─── Enviar pedido ─────────────────────────────────────────────────────────

  async function handleSubmitOrder(generalNotes: string) {
    if (cart.length === 0 || !sessionReady) return;
    setOrderStatus("submitting");

    try {
      const result = await submitOrder({
        tableId: table.id,
        restaurantId: table.restaurantId,
        waiterId: assignedWaiter?.id ?? null,
        sessionId: sessionIdRef.current,
        notes: generalNotes,
        items: cart.map((ci) => ({
          menuItemId: ci.menuItem.id,
          quantity: ci.quantity,
          unitPrice: Number(ci.menuItem.price),
          notes: ci.notes,
          customizations: ci.customizations,
        })),
      });

      if (result.error) throw new Error(result.error);

      const newOrderId = result.orderId!;
      setOrderId(newOrderId);
      setOrderStatus("success");
      dispatchCart({ type: "CLEAR" });
      setCartOpen(false);

      // Iniciar polling para detectar entrega
      startPolling(newOrderId, sessionIdRef.current);
    } catch {
      setOrderStatus("error");
    }
  }

  // ─── UI ───────────────────────────────────────────────────────────────────

  const filteredCategories =
    activeCategory === "all"
      ? categories
      : categories.filter((c) => c.id === activeCategory);

  const DIET_FILTERS: { key: DietFilter; label: string }[] = [
    { key: "containsPork",    label: "Porco" },
    { key: "containsGluten",  label: "Glúten" },
    { key: "containsDairy",   label: "Lacticínios" },
    { key: "containsSeafood", label: "Marisco" },
    { key: "containsNuts",    label: "Frutos secos" },
  ];

  // ─── FIX: mostrar rating mesmo se não há garçom atribuído ─────────────────
  if (showRating && orderId) {
    if (!assignedWaiter) {
      setShowRating(false);
    } else {
      return (
        <RatingForm
          orderId={orderId}
          waiter={assignedWaiter}
          sessionId={sessionIdRef.current}
          tableNumber={table.number}
          onDone={() => setShowRating(false)}
        />
      );
    }
  }

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 bg-gray-100 backdrop-blur border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-lg text-gray-800 leading-tight">
            {restaurant.name}
          </h1>
          <p className="text-xs text-gray-600" suppressHydrationWarning>
            Mesa {table.number}
          </p>
        </div>
        <button
          onClick={() => setCartOpen(true)}
          className="relative bg-blue-500 text-white rounded-full px-4 py-2 text-sm font-bold flex items-center gap-2 active:scale-95 transition-transform hover:bg-blue-600"
        >
          Pedido
          {cartCount > 0 && (
            <span className="bg-white text-blue-500 rounded-full w-5 h-5 flex items-center justify-center text-xs font-black">
              {cartCount}
            </span>
          )}
        </button>
      </header>

      {/* ── Filtros dietéticos ── */}
      <div className="px-4 pt-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-2">
          Remover da lista (alergias)
        </p>
        <div className="flex flex-wrap gap-2">
          {DIET_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => toggleFilter(key)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                activeFilters.has(key)
                  ? "bg-red-100 border-red-300 text-red-600 font-semibold"
                  : "bg-gray-200 border-gray-300 text-gray-600"
              } hover:bg-gray-300`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Categorias ── */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveCategory("all")}
          className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs border transition-all ${
            activeCategory === "all"
              ? "bg-blue-500 border-blue-500 text-white font-bold"
              : "bg-gray-200 border-gray-300 text-gray-600"
          } hover:bg-gray-300`}
        >
          Tudo
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs border transition-all ${
              activeCategory === cat.id
                ? "bg-blue-500 border-blue-500 text-white font-bold"
                : "bg-gray-200 border-gray-300 text-gray-600"
            } hover:bg-gray-300`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* ── Menu ── */}
      <main className="pb-28">
        {filteredCategories.map((category) => (
          <section key={category.id} className="mb-2">
            <h2 className="font-serif text-xl px-4 py-3 text-gray-800 flex items-center gap-2 after:flex-1 after:h-px after:bg-gray-200">
              {category.name}
            </h2>
            <div className="flex flex-col gap-2 px-4">
              {category.items.map((item) => {
                if (isHiddenByFilter(item)) return null;
                const outOfStock = isOutOfStock(item);
                const subs: SerializedSubstitution[] = [];
                for (const ing of item.ingredients) {
                  const key = `${item.id}:${ing.ingredientId}`;
                  if (subsMap[key]) subs.push(...subsMap[key]);
                }

                return (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    substitutions={subs}
                    outOfStock={outOfStock}
                    currentStock={stockMap[item.id]}
                    onAddToCart={(cartItem) =>
                      dispatchCart({ type: "ADD", item: cartItem })
                    }
                  />
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {/* ── Order Status Banner ── */}
      {orderStatus === "success" && (
        <div className="fixed bottom-20 left-4 right-4 bg-green-100 border border-green-300 rounded-2xl p-4 text-center z-40">
          <p className="text-green-600 font-semibold text-sm">
            ✅ Pedido enviado! A aguardar preparação...
          </p>
          <p className="text-green-500 text-xs mt-1">
            Receberá uma notificação quando estiver pronto.
          </p>
        </div>
      )}

      {/* ── Status dos Pedidos ── */}
      {sessionReady && orders.length > 0 && (
        <div className="px-4 pb-4 mt-2">
          <h2 className="font-serif text-xl mb-3 text-gray-800">Os meus pedidos</h2>
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-3"
            >
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-600">
                  {new Date(order.createdAt).toLocaleTimeString("pt-PT", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                  {order.status}
                </span>
              </div>
              {/* Botão manual para avaliar se pedido já entregue */}
              {order.status === "DELIVERED" && assignedWaiter && (
                <button
                  onClick={() => {
                    setOrderId(order.id);
                    setShowRating(true);
                  }}
                  className="mt-2 w-full text-xs bg-blue-500 text-white font-bold py-2 rounded-xl hover:bg-blue-600"
                >
                  ⭐ Avaliar o atendimento
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Cart Sheet ── */}
      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        total={cartTotal}
        onRemove={(key) => dispatchCart({ type: "REMOVE", cartKey: key })}
        onUpdateQty={(key, qty) =>
          dispatchCart({ type: "UPDATE_QTY", cartKey: key, quantity: qty })
        }
        onSubmit={handleSubmitOrder}
        submitting={orderStatus === "submitting"}
      />
    </div>
  );
}