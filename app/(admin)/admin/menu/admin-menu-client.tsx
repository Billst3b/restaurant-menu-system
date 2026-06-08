"use client";
// =============================================================================
// app/(admin)/admin/menu/admin-menu-client.tsx
// Fix: updateMenuItem usa FormData (suporte upload imagem)
// =============================================================================

import { useState } from "react";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  createMenuItem,
  deleteMenuItem,
  updateStock,
  createIngredient,
  updateMenuItem,
} from "./actions";
import Image from "next/image";

interface Props {
  categories: any[];
  allIngredients: any[];
}

export function AdminMenuClient({ categories: initialCategories, allIngredients }: Props) {
  const [categories, setCategories] = useState(initialCategories);
  const [showCatForm, setShowCatForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [showIngForm, setShowIngForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // ── Criar categoria ──
  async function handleCreateCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const restaurant = categories[0]?.restaurantId ?? "";
    await createCategory({
      restaurantId: restaurant,
      name: fd.get("name") as string,
      description: fd.get("description") as string,
      imageUrl: fd.get("imageUrl") as string,
      position: parseInt(fd.get("position") as string) || categories.length,
    });
    setShowCatForm(false);
    setLoading(false);
    window.location.reload();
  }

  // ── Criar item ──
  async function handleCreateItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    await createMenuItem(fd);
    setShowItemForm(null);
    setLoading(false);
    window.location.reload();
  }

  // ── Atualizar item — agora usa FormData directo (suporta upload de imagem) ──
  async function handleUpdateItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    // Passar o FormData directamente para suportar upload de ficheiro
    const fd = new FormData(e.currentTarget);
    await updateMenuItem(editItem.id, fd);
    setEditItem(null);
    setLoading(false);
    window.location.reload();
  }

  // ── Criar ingrediente ──
  async function handleCreateIngredient(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    await createIngredient({
      name: fd.get("name") as string,
      imageUrl: fd.get("imageUrl") as string,
    });
    setShowIngForm(false);
    setLoading(false);
    window.location.reload();
  }

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl text-gray-800">Cardápio</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowIngForm(!showIngForm)}
            className="text-xs border border-gray-300 text-gray-700 px-3 py-2 rounded-xl hover:bg-gray-100"
          >
            + Ingrediente
          </button>
          <button
            onClick={() => setShowCatForm(!showCatForm)}
            className="bg-blue-500 text-white font-bold px-4 py-2 rounded-xl text-sm hover:bg-blue-600"
          >
            + Categoria
          </button>
        </div>
      </div>

      {/* Form novo ingrediente */}
      {showIngForm && (
        <form onSubmit={handleCreateIngredient} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-4 flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-xs text-gray-600 block mb-1">Nome</label>
            <input name="name" required placeholder="ex: Tofu" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
          </div>
          <div className="w-20">
            <label className="text-xs text-gray-600 block mb-1">URL imagem</label>
            <input name="imageUrl" placeholder="URL" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
          </div>
          <button type="submit" disabled={loading} className="bg-blue-500 text-white font-bold px-4 py-2 rounded-xl text-sm hover:bg-blue-600">
            Guardar
          </button>
        </form>
      )}

      {/* Form nova categoria */}
      {showCatForm && (
        <form onSubmit={handleCreateCategory} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-4">
          <h2 className="font-serif text-lg mb-3 text-gray-800">Nova categoria</h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <input name="name" required placeholder="Nome (ex: Entradas)" className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
            <input name="imageUrl" placeholder="URL da Imagem" className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
            <input name="description" placeholder="Descrição (opcional)" className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none col-span-2 hover:border-blue-300 focus:border-blue-500" />
            <input name="position" type="number" placeholder="Posição (ordem)" className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="bg-blue-500 text-white font-bold px-5 py-2 rounded-xl text-sm disabled:opacity-50 hover:bg-blue-600">
              {loading ? "..." : "Criar categoria"}
            </button>
            <button type="button" onClick={() => setShowCatForm(false)} className="px-5 py-2 rounded-xl text-sm text-gray-600 border border-gray-300 hover:bg-gray-100">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Categorias e itens */}
      <div className="flex flex-col gap-6">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-gray-50 border border-gray-200 rounded-2xl overflow-hidden">
            {/* Header da categoria */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                {cat.imageUrl && (
                  <Image src={cat.imageUrl} alt={cat.name} width={40} height={40} className="rounded-full" />
                )}
                <div>
                  <h2 className="font-serif text-lg text-gray-800">{cat.name}</h2>
                  <p className="text-xs text-gray-600">{cat.items.length} itens</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateCategory(cat.id, { isActive: !cat.isActive })}
                  className={`text-xs px-3 py-1.5 rounded-lg border ${cat.isActive ? "border-green-300 text-green-600" : "border-red-300 text-red-600"} hover:bg-gray-100`}
                >
                  {cat.isActive ? "● Activa" : "○ Inactiva"}
                </button>
                <button
                  onClick={() => setShowItemForm(cat.id)}
                  className="text-xs bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg hover:bg-blue-600"
                >
                  + Item
                </button>
                <button
                  onClick={async () => {
                    if (confirm("Excluir esta categoria e todos os seus itens?")) {
                      await deleteCategory(cat.id);
                      window.location.reload();
                    }
                  }}
                  className="text-xs border border-red-300 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-100"
                >
                  Excluir
                </button>
              </div>
            </div>

            {/* Form novo item */}
            {showItemForm === cat.id && (
              <form onSubmit={handleCreateItem} className="p-4 bg-gray-100 border-b border-gray-200">
                <h3 className="text-sm font-semibold mb-3 text-gray-800">Novo item em {cat.name}</h3>
                <input type="hidden" name="categoryId" value={cat.id} />
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <input name="name" required placeholder="Nome do prato" className="col-span-2 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  <textarea name="description" placeholder="Descrição" rows={2} className="col-span-2 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none resize-none hover:border-blue-300 focus:border-blue-500" />
                  <div>
                    <label className="text-xs text-gray-600 block mb-1">Preço (MT)</label>
                    <input name="price" type="number" step="0.01" required placeholder="0.00" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 block mb-1">Posição</label>
                    <input name="position" type="number" placeholder="0" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-gray-600 block mb-1">
                      Imagem <span className="text-gray-400">(upload directo para Supabase)</span>
                    </label>
                    <input
                      name="image"
                      type="file"
                      accept="image/*"
                      className="text-xs text-gray-600 file:bg-gray-200 file:border-0 file:rounded-lg file:px-3 file:py-1.5 file:text-gray-800 file:text-xs file:mr-2 w-full"
                    />
                  </div>
                </div>

                {/* Flags dietéticas */}
                <div className="mb-3">
                  <p className="text-xs text-gray-600 mb-2">Contém / É:</p>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { name: "containsPork", label: "Porco" },
                      { name: "containsGluten", label: "Glúten" },
                      { name: "containsDairy", label: "Lacticínios" },
                      { name: "containsSeafood", label: "Marisco" },
                      { name: "containsNuts", label: "Frutos secos" },
                      { name: "isVegetarian", label: "Vegetariano" },
                      { name: "isVegan", label: "Vegan" },
                      { name: "isSpicy", label: "Picante" },
                    ].map(({ name, label }) => (
                      <label key={name} className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                        <input type="checkbox" name={name} className="accent-blue-500" />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Stock */}
                <div className="flex items-center gap-4 mb-3">
                  <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" name="trackStock" defaultChecked className="accent-blue-500" />
                    Controlar stock
                  </label>
                  <input
                    name="stockQty"
                    type="number"
                    placeholder="Stock inicial"
                    className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none w-32 hover:border-blue-300 focus:border-blue-500"
                  />
                </div>

                {/* Ingredientes */}
                {allIngredients.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-2">Ingredientes:</p>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                      {allIngredients.map((ing) => (
                        <label key={ing.id} className="flex items-center gap-1 text-xs text-gray-600 bg-gray-200 px-2 py-1 rounded-lg cursor-pointer">
                          <input type="checkbox" name="ingredientIds" value={ing.id} className="accent-blue-500" />
                          {ing.name}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button type="submit" disabled={loading} className="bg-blue-500 text-white font-bold px-5 py-2 rounded-xl text-sm disabled:opacity-50 hover:bg-blue-600">
                    {loading ? "A carregar imagem..." : "Criar item"}
                  </button>
                  <button type="button" onClick={() => setShowItemForm(null)} className="px-5 py-2 rounded-xl text-sm text-gray-600 border border-gray-300 hover:bg-gray-100">
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* Form edição item */}
            {editItem && editItem.categoryId === cat.id && (
              <form onSubmit={handleUpdateItem} className="p-4 bg-gray-100 border-b border-gray-200">
                <h3 className="text-sm font-semibold mb-3 text-gray-800">Editar: {editItem.name}</h3>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <input name="name" defaultValue={editItem.name} required placeholder="Nome do prato" className="col-span-2 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  <textarea name="description" defaultValue={editItem.description ?? ""} placeholder="Descrição" rows={2} className="col-span-2 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none resize-none hover:border-blue-300 focus:border-blue-500" />
                  <div>
                    <label className="text-xs text-gray-600 block mb-1">Preço (MT)</label>
                    <input name="price" type="number" step="0.01" defaultValue={editItem.price} required placeholder="0.00" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 block mb-1">Posição</label>
                    <input name="position" type="number" defaultValue={editItem.position} placeholder="0" className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-gray-600 block mb-1">
                      Nova imagem <span className="text-gray-400">(deixa vazio para manter a actual)</span>
                    </label>
                    {editItem.imageUrl && (
                      <div className="mb-2">
                        <Image
                          src={editItem.imageUrl}
                          alt={editItem.name}
                          width={64}
                          height={64}
                          className="rounded-lg object-cover"
                        />
                      </div>
                    )}
                    <input
                      name="image"
                      type="file"
                      accept="image/*"
                      className="text-xs text-gray-600 file:bg-gray-200 file:border-0 file:rounded-lg file:px-3 file:py-1.5 file:text-gray-800 file:text-xs file:mr-2 w-full"
                    />
                  </div>
                </div>

                {/* Flags dietéticas */}
                <div className="mb-3">
                  <p className="text-xs text-gray-600 mb-2">Contém / É:</p>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { name: "containsPork",    label: "Porco",        val: editItem.containsPork },
                      { name: "containsGluten",  label: "Glúten",       val: editItem.containsGluten },
                      { name: "containsDairy",   label: "Lacticínios",  val: editItem.containsDairy },
                      { name: "containsSeafood", label: "Marisco",      val: editItem.containsSeafood },
                      { name: "containsNuts",    label: "Frutos secos", val: editItem.containsNuts },
                      { name: "isVegetarian",    label: "Vegetariano",  val: editItem.isVegetarian },
                      { name: "isVegan",         label: "Vegan",        val: editItem.isVegan },
                      { name: "isSpicy",         label: "Picante",      val: editItem.isSpicy },
                    ].map(({ name, label, val }) => (
                      <label key={name} className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                        <input type="checkbox" name={name} defaultChecked={val} className="accent-blue-500" />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Stock */}
                <div className="flex items-center gap-4 mb-3">
                  <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" name="trackStock" defaultChecked={editItem.stock?.trackStock ?? true} className="accent-blue-500" />
                    Controlar stock
                  </label>
                  <input
                    name="stockQty"
                    type="number"
                    defaultValue={editItem.stock?.quantity ?? 0}
                    placeholder="Quantidade"
                    className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none w-32 hover:border-blue-300 focus:border-blue-500"
                  />
                </div>

                {/* Ingredientes */}
                {allIngredients.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-2">Ingredientes:</p>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                      {allIngredients.map((ing) => (
                        <label key={ing.id} className="flex items-center gap-1 text-xs text-gray-600 bg-gray-200 px-2 py-1 rounded-lg cursor-pointer">
                          <input
                            type="checkbox"
                            name="ingredientIds"
                            value={ing.id}
                            defaultChecked={editItem.ingredients?.some((i: any) => i.ingredientId === ing.id)}
                            className="accent-blue-500"
                          />
                          {ing.name}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button type="submit" disabled={loading} className="bg-blue-500 text-white font-bold px-5 py-2 rounded-xl text-sm disabled:opacity-50 hover:bg-blue-600">
                    {loading ? "A guardar..." : "Actualizar item"}
                  </button>
                  <button type="button" onClick={() => setEditItem(null)} className="px-5 py-2 rounded-xl text-sm text-gray-600 border border-gray-300 hover:bg-gray-100">
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* Lista de itens */}
            <div className="divide-y divide-gray-200">
              {cat.items.length === 0 ? (
                <p className="text-xs text-gray-600 px-5 py-4">Nenhum item ainda</p>
              ) : (
                cat.items.map((item: any) => (
                  <div key={item.id} className="flex items-center gap-3 px-5 py-3">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={40}
                        height={40}
                        className="rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                      <p className="text-xs text-gray-600 truncate">{item.description}</p>
                      <p className={`text-xs mt-0.5 ${(item.stock?.quantity ?? 0) <= 0 ? "text-red-600" : "text-green-600"}`}>
                        Stock: {item.stock?.quantity ?? 0}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-blue-500 flex-shrink-0">
                      {Number(item.price).toFixed(2)} MT
                    </p>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => updateStock(item.id, (item.stock?.quantity ?? 0) - 1)}
                        className="w-6 h-6 rounded-full border border-gray-300 text-gray-600 text-xs flex items-center justify-center hover:bg-gray-100"
                      >−</button>
                      <button
                        onClick={() => updateStock(item.id, (item.stock?.quantity ?? 0) + 10)}
                        className="w-6 h-6 rounded-full border border-green-300 text-green-600 text-xs flex items-center justify-center hover:bg-green-100"
                      >+</button>
                    </div>
                    <button
                      onClick={() => setEditItem(item)}
                      className="text-[10px] text-blue-600 border border-blue-300 px-2 py-1 rounded-lg flex-shrink-0 hover:bg-blue-100"
                    >
                      Editar
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm(`Excluir "${item.name}"?`)) {
                          await deleteMenuItem(item.id);
                          window.location.reload();
                        }
                      }}
                      className="text-[10px] text-red-600 border border-red-300 px-2 py-1 rounded-lg flex-shrink-0 hover:bg-red-100"
                    >
                      Excluir
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}