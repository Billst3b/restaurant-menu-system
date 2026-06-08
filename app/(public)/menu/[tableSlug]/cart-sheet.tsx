"use client";

import { useState } from "react";
import type { CartItem } from "./menu-client";

interface Props {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  total: number;
  onRemove: (key: string) => void;
  onUpdateQty: (key: string, qty: number) => void;
  onSubmit: (notes: string) => Promise<void>;
  submitting: boolean;
}

export function CartSheet({
  open,
  onClose,
  cart,
  total,
  onRemove,
  onUpdateQty,
  onSubmit,
  submitting,
}: Props) {
  const [notes, setNotes] = useState("");

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/70 z-40 transition-opacity ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 rounded-t-3xl transition-transform duration-300 max-h-[82vh] flex flex-col ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-4 mb-3 flex-shrink-0" />

        <div className="overflow-y-auto flex-1 px-5 pb-2">
          <h2 className="font-serif text-2xl mb-4 text-gray-800">O meu pedido</h2>

          {cart.length === 0 ? (
            <p className="text-gray-600 text-sm text-center py-10">
              Nenhum item adicionado ainda
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {cart.map((ci) => (
                <div
                  key={ci.cartKey}
                  className="flex gap-3 p-3 bg-gray-100 rounded-xl"
                >
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800">
                      {ci.menuItem.name}
                    </p>
                    {ci.customizations.map((c) => (
                      <p key={c.ingredientId} className="text-[10px] text-blue-500 mt-0.5">
                        {c.type === "REMOVE"
                          ? `Sem ${c.ingredientName}`
                          : `${c.ingredientName} → ${c.substituteName}`}
                      </p>
                    ))}
                    {ci.notes && (
                      <p className="text-[10px] text-gray-600 mt-0.5 italic">
                        {ci.notes}
                      </p>
                    )}
                  </div>

                  {/* Qty controls */}
                  <div className="flex flex-col items-end justify-between">
                    <p className="text-blue-500 font-bold text-sm">
                      {(Number(ci.menuItem.price) * ci.quantity).toFixed(2)} MT
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        onClick={() => {
                          if (ci.quantity <= 1) onRemove(ci.cartKey);
                          else onUpdateQty(ci.cartKey, ci.quantity - 1);
                        }}
                        className="w-6 h-6 rounded-full border border-gray-300 text-gray-600 text-sm flex items-center justify-center hover:bg-gray-200"
                      >
                        −
                      </button>
                      <span className="text-sm font-semibold w-4 text-center text-gray-800">
                        {ci.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQty(ci.cartKey, ci.quantity + 1)}
                        className="w-6 h-6 rounded-full border border-blue-300 text-blue-600 text-sm flex items-center justify-center hover:bg-blue-100"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Total */}
          {cart.length > 0 && (
            <div className="flex justify-between py-4 border-t border-gray-200 mt-3 text-base font-bold text-gray-800">
              <span>Total</span>
              <span className="text-blue-500">{total.toFixed(2)} MT</span>
            </div>
          )}

          {/* Notas gerais */}
          <textarea
            className="w-full bg-gray-100 border border-gray-300 rounded-xl p-3 text-sm text-gray-800 placeholder:text-gray-600 outline-none resize-none focus:border-blue-500 mt-1"
            rows={2}
            placeholder="Observações gerais (ex: alergia a amendoins...)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* CTA fixo */}
        <div className="px-5 pb-8 pt-3 flex-shrink-0 border-t border-gray-200">
          <button
            disabled={cart.length === 0 || submitting}
            onClick={() => onSubmit(notes)}
            className="w-full bg-blue-500 disabled:opacity-40 text-white font-bold py-4 rounded-2xl text-base active:scale-[0.99] transition-transform hover:bg-blue-600"
          >
            {submitting ? "A enviar..." : "Enviar pedido para a cozinha"}
          </button>
        </div>
      </div>
    </>
  );
}