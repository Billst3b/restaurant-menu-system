"use client";
// =============================================================================
// app/(admin)/admin/tables/admin-tables-client.tsx
// Interface de gestão de mesas com geração de QR codes
// =============================================================================

import { useState, useRef } from "react";
import QRCode from "qrcode"; // npm install qrcode @types/qrcode
import { createTable, deleteTable, assignWaiterToTable } from "./actions";

interface TableWithDetails {
  id: string;
  number: number;
  slug: string;
  isActive: boolean;
  qrCodeUrl: string | null;
  assignments: { waiter: { name: string } }[];
  _count: { orders: number };
}

interface Props {
  restaurant: { id: string; name: string };
  tables: TableWithDetails[];
  waiters: { id: string; name: string }[];
  baseUrl: string;
}

export function AdminTablesClient({ restaurant, tables: initialTables, waiters, baseUrl }: Props) {
  const [tables, setTables] = useState(initialTables);
  const [creatingTable, setCreatingTable] = useState(false);
  const [newNumber, setNewNumber] = useState("");
  const [qrCanvases, setQrCanvases] = useState<Record<string, string>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Gerar QR code como Data URL
  async function generateQR(tableSlug: string): Promise<string> {
    const url = `${baseUrl}/menu/${tableSlug}`;
    const dataUrl = await QRCode.toDataURL(url, {
      width: 400,
      margin: 2,
      color: { dark: "#0C0B09", light: "#F0EAD6" },
      errorCorrectionLevel: "M",
    });
    return dataUrl;
  }

  async function handleShowQR(table: TableWithDetails) {
    if (qrCanvases[table.id]) return; // já gerado
    const dataUrl = await generateQR(table.slug);
    setQrCanvases((prev) => ({ ...prev, [table.id]: dataUrl }));
  }

  async function handleDownloadQR(table: TableWithDetails) {
    const dataUrl = await generateQR(table.slug);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `qr-mesa-${table.number}.png`;
    a.click();
  }

  async function handleCreate() {
    const num = parseInt(newNumber);
    if (!num || num < 1) return;
    setCreatingTable(true);
    await createTable({
      restaurantId: restaurant.id,
      number: num,
      slug: `mesa-${num}`,
    });
    setCreatingTable(false);
    setNewNumber("");
    // Refresh via router se necessário
    window.location.reload();
  }

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl text-gray-800">Mesas & QR Codes</h1>
          <p className="text-xs text-gray-600 mt-1">{tables.length} mesas configuradas</p>
        </div>

        {/* Criar mesa */}
        <div className="flex gap-2 items-center">
          <input
            type="number"
            placeholder="Nº da mesa"
            value={newNumber}
            onChange={(e) => setNewNumber(e.target.value)}
            className="w-28 bg-gray-100 border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none hover:border-blue-300 focus:border-blue-500"
          />
          <button
            onClick={handleCreate}
            disabled={creatingTable}
            className="bg-blue-500 text-white font-bold px-4 py-2 rounded-xl text-sm disabled:opacity-50 hover:bg-blue-600"
          >
            {creatingTable ? "..." : "+ Criar"}
          </button>
        </div>
      </div>

      {/* Grid de mesas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tables.map((table) => {
          const menuUrl = `${baseUrl}/menu/${table.slug}`;
          const qrSrc = qrCanvases[table.id];

          return (
            <div
              key={table.id}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-serif text-xl text-blue-500">
                    Mesa {table.number}
                  </h3>
                  <p className="text-xs text-gray-600 mt-0.5">
                    /{table.slug} · {table._count.orders} pedidos totais
                  </p>
                  {table.assignments[0] && (
                    <p className="text-xs text-green-600 mt-1">
                      {table.assignments[0].waiter.name}
                    </p>
                  )}
                </div>
                <span
                  className={`text-[10px] px-2 py-1 rounded-full border ${
                    table.isActive
                      ? "border-green-300 text-green-600 bg-green-100"
                      : "border-red-300 text-red-600 bg-red-100"
                  }`}
                >
                  {table.isActive ? "● Activa" : "○ Inactiva"}
                </span>
              </div>

              {/* URL */}
              <div className="bg-gray-100 rounded-lg px-3 py-2 text-[10px] text-gray-600 font-mono mb-3 break-all">
                {menuUrl}
              </div>

              {/* QR Code preview */}
              {qrSrc && (
                <div className="flex justify-center mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrSrc}
                    alt={`QR Mesa ${table.number}`}
                    className="w-40 h-40 rounded-xl border border-gray-300"
                  />
                </div>
              )}

              {/* Acções */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleShowQR(table)}
                  className="flex-1 text-xs border border-blue-300 text-blue-600 px-3 py-2 rounded-xl hover:bg-blue-100 transition-colors"
                >
                  {qrSrc ? "✅ QR gerado" : "Ver QR"}
                </button>
                <button
                  onClick={() => handleDownloadQR(table)}
                  className="flex-1 text-xs bg-blue-500 text-white font-semibold px-3 py-2 rounded-xl hover:bg-blue-600"
                >
                  Download QR
                </button>
              </div>

              {/* Atribuir garçom */}
              <div className="mt-3">
                <select
                  className="w-full bg-gray-100 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-700 outline-none hover:border-blue-300 focus:border-blue-500"
                  defaultValue={table.assignments[0]?.waiter?.name ?? ""}
                  onChange={async (e) => {
                    const waiterId = waiters.find((w) => w.name === e.target.value)?.id;
                    if (waiterId) {
                      await assignWaiterToTable({ tableId: table.id, waiterId });
                    }
                  }}
                >
                  <option value="">Atribuir garçom...</option>
                  {waiters.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Canvas oculto para geração */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}