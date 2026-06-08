"use client";
// =============================================================================
// app/(public)/menu/[tableSlug]/menu-item-card.tsx
// Fix: botão "Personalizar" aparece sempre (para adicionar notas ao item),
//      mesmo quando não há ingredientes/substituições configurados.
//      Ingredientes e substituições só aparecem se existirem.
// =============================================================================

import { useState, useCallback } from "react";
import Image from "next/image";
import type {
  CartItem,
  CartItemCustomization,
  IngredientWithDetails,
  MenuItemFull,
} from "./menu-client";
import type { SerializedSubstitution } from "./page";

interface Props {
  item: MenuItemFull;
  substitutions: SerializedSubstitution[];
  outOfStock: boolean;
  currentStock: number | null | undefined;
  onAddToCart: (item: CartItem) => void;
}

function generateCartKey(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function MenuItemCard({
  item,
  substitutions,
  outOfStock,
  currentStock,
  onAddToCart,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [customizations, setCustomizations] = useState<
    Record<string, CartItemCustomization>
  >({});
  const [notes, setNotes] = useState("");

  // Agrupar substituições por ingredientId
  const subsByIngredient: Record<string, SerializedSubstitution[]> = {};
  for (const sub of substitutions) {
    subsByIngredient[sub.ingredientId] = [
      ...(subsByIngredient[sub.ingredientId] ?? []),
      sub,
    ];
  }

  const handleRemove = useCallback((ing: IngredientWithDetails) => {
    setCustomizations((prev) => {
      const next = { ...prev };
      if (next[ing.ingredientId]?.type === "REMOVE") {
        delete next[ing.ingredientId];
      } else {
        next[ing.ingredientId] = {
          ingredientId: ing.ingredientId,
          ingredientName: ing.ingredient.name,
          type: "REMOVE",
          extraCost: 0,
        };
      }
      return next;
    });
  }, []);

  const handleSubstitute = useCallback(
    (ing: IngredientWithDetails, sub: SerializedSubstitution | null) => {
      setCustomizations((prev) => {
        const next = { ...prev };
        if (!sub) {
          delete next[ing.ingredientId];
        } else {
          next[ing.ingredientId] = {
            ingredientId: ing.ingredientId,
            ingredientName: ing.ingredient.name,
            type: "SUBSTITUTE",
            substituteId: sub.substituteId,
            substituteName: sub.substitute.name,
            extraCost: sub.extraCost,
          };
        }
        return next;
      });
    },
    []
  );

  function handleAddToCart() {
    const cartItem: CartItem = {
      menuItem: item,
      quantity,
      customizations: Object.values(customizations),
      notes: notes || undefined,
      cartKey: generateCartKey(),
    };
    onAddToCart(cartItem);
    setModalOpen(false);
    setQuantity(1);
    setCustomizations({});
    setNotes("");
  }

  // FIX: "Personalizar" aparece sempre — permite pelo menos adicionar notas.
  // Antes só aparecia se o item tinha ingredientes removíveis ou substituições.
  // Agora o modal mostra ingredientes SE existirem, e sempre mostra notas + qty.
  const hasIngredients = item.ingredients.length > 0;
  const hasSubstitutions = substitutions.length > 0;

  const extraCost = Object.values(customizations).reduce(
    (s, c) => s + c.extraCost,
    0
  );

  const currentCust = Object.values(customizations);

  return (
    <>
      {/* ── Card ── */}
      <div
        className={`bg-gray-50 border border-gray-200 rounded-2xl overflow-hidden flex transition-opacity ${
          outOfStock ? "opacity-55" : ""
        }`}
      >
        {/* Imagem */}
        {item.imageUrl ? (
          <div className="relative w-24 h-24 flex-shrink-0 bg-gray-200">
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              className="object-cover"
              sizes="96px"
            />
          </div>
        ) : (
          <div className="w-24 h-24 flex-shrink-0 bg-gray-100 flex items-center justify-center">
            <span className="text-3xl text-gray-300">🍽</span>
          </div>
        )}

        {/* Info */}
        <div className="flex-1 p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-gray-800 leading-tight">{item.name}</p>
              <p className="text-sm font-bold text-blue-500 whitespace-nowrap">
                {Number(item.price).toFixed(2)} MT
              </p>
            </div>
            {item.description && (
              <p className="text-[11px] text-gray-600 mt-1 leading-snug line-clamp-2">
                {item.description}
              </p>
            )}

            {/* Customizações aplicadas */}
            {currentCust.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {currentCust.map((c) => (
                  <span
                    key={c.ingredientId}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 border border-blue-300 text-blue-600"
                  >
                    {c.type === "REMOVE"
                      ? `Sem ${c.ingredientName}`
                      : `${c.ingredientName} → ${c.substituteName}`}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-2 gap-2">
            {outOfStock ? (
              <span className="text-[10px] font-bold bg-red-100 text-red-600 px-3 py-1 rounded-full">
                ESGOTADO
              </span>
            ) : (
              <>
                {/* FIX: botão Personalizar sempre visível */}
                <button
                  onClick={() => setModalOpen(true)}
                  className="text-xs text-blue-600 border border-blue-300 px-3 py-1.5 rounded-full font-medium hover:bg-blue-100 transition-colors"
                >
                  Personalizar
                </button>
                <button
                  onClick={() => {
                    onAddToCart({
                      menuItem: item,
                      quantity: 1,
                      customizations: [],
                      cartKey: generateCartKey(),
                    });
                  }}
                  className="bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-full active:scale-95 transition-transform hover:bg-blue-600"
                >
                  + Adicionar
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Modal de personalização ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setModalOpen(false)}
          />

          <div className="relative w-full bg-white border-t border-gray-200 rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto">
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-4" />

            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-serif text-xl text-gray-800">{item.name}</h3>
                <p className="text-blue-500 font-bold">
                  {(Number(item.price) + extraCost).toFixed(2)} MT
                  {extraCost > 0 && (
                    <span className="text-xs text-gray-600 ml-1">
                      (+{extraCost.toFixed(2)} extras)
                    </span>
                  )}
                </p>
              </div>
              {/* Quantidade */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full border border-blue-300 text-blue-600 flex items-center justify-center text-lg font-bold hover:bg-blue-100"
                >
                  −
                </button>
                <span className="font-bold text-lg w-5 text-center text-gray-800">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 rounded-full border border-blue-300 text-blue-600 flex items-center justify-center text-lg font-bold hover:bg-blue-100"
                >
                  +
                </button>
              </div>
            </div>

            {/* Ingredientes — só aparece se o item tiver ingredientes configurados */}
            {hasIngredients && (
              <div className="mb-4">
                <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-3">
                  Personalizar ingredientes
                </p>
                <div className="flex flex-col gap-2">
                  {item.ingredients.map((ingRow) => {
                    const cust = customizations[ingRow.ingredientId];
                    const availSubs = subsByIngredient[ingRow.ingredientId] ?? [];
                    const isRemoved = cust?.type === "REMOVE";
                    const isSubbed = cust?.type === "SUBSTITUTE";

                    return (
                      <div
                        key={ingRow.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                          isRemoved
                            ? "bg-red-100 border-red-300"
                            : isSubbed
                            ? "bg-green-100 border-green-300"
                            : "bg-gray-100 border-gray-200"
                        }`}
                      >
                        <div className="flex-1">
                          <p
                            className={`text-sm font-medium text-gray-800 ${
                              isRemoved ? "line-through text-gray-600" : ""
                            }`}
                          >
                            {ingRow.ingredient.name}
                          </p>
                          {isSubbed && (
                            <p className="text-xs text-green-600 font-semibold mt-0.5">
                              → {cust.substituteName}
                            </p>
                          )}

                          {availSubs.length > 0 && !isRemoved && (
                            <select
                              className="mt-2 w-full bg-gray-200 border border-gray-300 rounded-lg text-xs px-2 py-1.5 text-gray-700 outline-none hover:border-blue-300 focus:border-blue-500"
                              value={cust?.substituteId ?? ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (!val) {
                                  handleSubstitute(ingRow, null);
                                } else {
                                  const chosen = availSubs.find(
                                    (s) => s.substituteId === val
                                  );
                                  handleSubstitute(ingRow, chosen ?? null);
                                }
                              }}
                            >
                              <option value="">Substituir por...</option>
                              {availSubs.map((sub) => (
                                <option key={sub.id} value={sub.substituteId}>
                                  {sub.substitute.name}
                                  {sub.extraCost > 0
                                    ? ` (+${sub.extraCost.toFixed(2)} MT)`
                                    : ""}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {ingRow.isRemovable && !isSubbed && (
                          <button
                            onClick={() => handleRemove(ingRow)}
                            className={`text-xs px-2.5 py-1 rounded-full border font-semibold transition-colors mt-0.5 ${
                              isRemoved
                                ? "bg-red-300 border-red-400 text-red-600"
                                : "border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600"
                            } hover:bg-red-100`}
                          >
                            {isRemoved ? "Repor" : "Remover"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Se não há ingredientes, mostrar mensagem encorajando uso das notas */}
            {!hasIngredients && (
              <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-3">
                <p className="text-xs text-blue-600">
                  💡 Use as observações abaixo para indicar preferências ou alergias específicas.
                </p>
              </div>
            )}

            {/* Notas */}
            <div className="mb-5">
              <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-2">
                Observações
              </p>
              <textarea
                className="w-full bg-gray-100 border border-gray-300 rounded-xl p-3 text-sm text-gray-800 placeholder:text-gray-600 outline-none resize-none focus:border-blue-500 transition-colors"
                rows={2}
                placeholder="ex: bem passado, sem sal, alergia a amendoins..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {/* CTA */}
            <button
              onClick={handleAddToCart}
              className="w-full bg-blue-500 text-white font-bold py-4 rounded-2xl text-base active:scale-[0.99] transition-transform hover:bg-blue-600"
            >
              Adicionar ao pedido —{" "}
              {((Number(item.price) + extraCost) * quantity).toFixed(2)} MT
            </button>
          </div>
        </div>
      )}
    </>
  );
}