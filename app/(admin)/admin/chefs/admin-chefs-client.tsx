// app/(admin)/admin/chefs/admin-chefs-client.tsx
"use client";

import { useState } from "react";
import { createChefWithPassword, updateChef, deleteChef } from "./actions";

interface ChefWithStats {
  id: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  isActive: boolean;
  profile: { email: string };
  totalOrdersPrepared: number;
}

interface Props {
  restaurant: { id: string; name: string };
  chefs: ChefWithStats[];
}

export function AdminChefsClient({ restaurant, chefs: initialChefs }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chefs, setChefs] = useState(initialChefs);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await createChefWithPassword(fd);
    if (res?.error) setError(res.error);
    else setShowForm(false);
    setLoading(false);
  }

  async function handleToggleActive(chefId: string, isActive: boolean) {
    await updateChef(chefId, { isActive: !isActive });
    window.location.reload();
  }

  async function handleDelete(chefId: string) {
    if (confirm("Tem certeza?")) {
      await deleteChef(chefId);
      window.location.reload();
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-serif text-2xl">👨‍🍳 Chefs de Cozinha</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-500 text-white px-4 py-2 rounded-xl text-sm">
          + Adicionar Chef
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 border rounded-2xl p-5 mb-6">
          <h2 className="font-semibold mb-3">Novo Chef</h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <input name="name" required placeholder="Nome" className="bg-white border rounded-xl px-3 py-2 text-sm" />
            <input name="email" type="email" required placeholder="Email" className="bg-white border rounded-xl px-3 py-2 text-sm" />
            <input name="password" type="password" required minLength={8} placeholder="Password" className="bg-white border rounded-xl px-3 py-2 text-sm" />
            <input name="phone" placeholder="Telefone" className="bg-white border rounded-xl px-3 py-2 text-sm" />
          </div>
          {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
          <button type="submit" disabled={loading} className="bg-blue-500 text-white px-5 py-2 rounded-xl">
            {loading ? "A criar..." : "Criar Chef"}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {chefs.map((chef:any) => (
          <div key={chef.id} className={`bg-gray-50 border rounded-2xl p-4 ${!chef.isActive && "opacity-60"}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{chef.name}</p>
                <p className="text-xs text-gray-600">{chef.profile.email}</p>
                <p className="text-xs text-green-600 mt-1">📦 {chef.totalOrdersPrepared} pedidos preparados</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleToggleActive(chef.id, chef.isActive)} className="text-xs px-3 py-1 rounded-lg border">
                  {chef.isActive ? "Desactivar" : "Activar"}
                </button>
                <button onClick={() => handleDelete(chef.id)} className="text-xs px-3 py-1 rounded-lg border border-red-300 text-red-600">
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