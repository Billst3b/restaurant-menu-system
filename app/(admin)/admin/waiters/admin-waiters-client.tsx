// app/(admin)/admin/waiters/admin-waiters-client.tsx
"use client";

import { useState } from "react";
import { inviteWaiter, createWaiterWithPassword, updateWaiter, deleteWaiter } from "./actions";

interface WaiterWithStats {
  id: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  isActive: boolean;
  profile: { email: string };
  assignments: { table: { number: number } }[];
  tablesServedCount: number;
  totalOrdersDelivered: number;
  ordersToday: number;
}

interface Props {
  restaurant: { id: string; name: string };
  waiters: WaiterWithStats[];
}

export function AdminWaitersClient({ restaurant, waiters }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [createMode, setCreateMode] = useState<"password" | "invite">("password");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreateWithPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await createWaiterWithPassword(fd);
    if (res?.error) setError(res.error);
    else window.location.reload();
    setLoading(false);
  }

  async function handleInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await inviteWaiter(fd);
    if (res?.error) setError(res.error);
    else window.location.reload();
    setLoading(false);
  }

  async function handleToggleActive(waiter: WaiterWithStats) {
    await updateWaiter(waiter.id, { isActive: !waiter.isActive });
    window.location.reload();
  }

  async function handleDelete(waiterId: string) {
    if (confirm("Tem certeza que deseja excluir este garçom?")) {
      await deleteWaiter(waiterId);
      window.location.reload();
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl text-gray-800">Garçons</h1>
          <p className="text-xs text-gray-600 mt-1">{waiters.length} registados</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-500 text-white font-bold px-4 py-2 rounded-xl text-sm hover:bg-blue-600"
        >
          + Adicionar
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-6">
          <h2 className="font-serif text-lg mb-3 text-gray-800">Novo garçom</h2>

          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setCreateMode("password")}
              className={`px-4 py-1.5 rounded-full text-xs border font-medium transition-all ${
                createMode === "password"
                  ? "bg-blue-500 border-blue-500 text-white"
                  : "bg-gray-200 border-gray-300 text-gray-600"
              }`}
            >
              Criar com password
            </button>
            <button
              type="button"
              onClick={() => setCreateMode("invite")}
              className={`px-4 py-1.5 rounded-full text-xs border font-medium transition-all ${
                createMode === "invite"
                  ? "bg-blue-500 border-blue-500 text-white"
                  : "bg-gray-200 border-gray-300 text-gray-600"
              }`}
            >
              Convidar por email
            </button>
          </div>

          {createMode === "password" && (
            <form onSubmit={handleCreateWithPassword}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <input name="name" required placeholder="Nome completo" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <input name="email" type="email" required placeholder="Email" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <input name="password" type="password" required minLength={8} placeholder="Password" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <input name="phone" placeholder="Telefone" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <div className="col-span-2">
                  <label className="text-xs text-gray-600 mb-1 block">Foto</label>
                  <input name="avatar" type="file" accept="image/*" className="text-xs" />
                </div>
              </div>
              {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
              <button type="submit" disabled={loading} className="bg-blue-500 text-white px-5 py-2 rounded-xl">
                {loading ? "A criar..." : "Criar garçom"}
              </button>
            </form>
          )}

          {createMode === "invite" && (
            <form onSubmit={handleInvite}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <input name="name" required placeholder="Nome completo" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <input name="email" type="email" required placeholder="Email" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <input name="phone" placeholder="Telefone" className="bg-white border rounded-xl px-3 py-2.5 text-sm" />
                <div>
                  <label className="text-xs text-gray-600 mb-1 block">Foto</label>
                  <input name="avatar" type="file" accept="image/*" className="text-xs" />
                </div>
              </div>
              {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
              <button type="submit" disabled={loading} className="bg-blue-500 text-white px-5 py-2 rounded-xl">
                {loading ? "A enviar convite..." : "Enviar convite"}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {waiters.map((waiter) => (
          <div key={waiter.id} className={`bg-gray-50 border rounded-2xl p-4 ${!waiter.isActive && "opacity-60"}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-800">{waiter.name}</p>
                <p className="text-xs text-gray-600">{waiter.profile.email}</p>
                {waiter.assignments.length > 0 && (
                  <p className="text-xs text-blue-500 mt-0.5">
                    Mesas: {waiter.assignments.map((a) => a.table.number).join(", ")}
                  </p>
                )}
                <div className="flex gap-3 mt-2">
                  <span className="text-xs text-gray-500">📦 {waiter.totalOrdersDelivered} entregas</span>
                  <span className="text-xs text-gray-500">📋 {waiter.ordersToday} hoje</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleToggleActive(waiter)} className="text-xs px-3 py-1.5 rounded-lg border">
                  {waiter.isActive ? "Desactivar" : "Activar"}
                </button>
                <button onClick={() => handleDelete(waiter.id)} className="text-xs px-3 py-1.5 rounded-lg border border-red-300 text-red-600">
                  Excluir
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}