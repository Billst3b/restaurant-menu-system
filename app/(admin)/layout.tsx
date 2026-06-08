// app/(admin)/layout.tsx
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  const NAV = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/menu", label: "Cardápio" },
    { href: "/admin/tables", label: "Mesas & QR" },
    { href: "/admin/waiters", label: "Garçons" },
    { href: "/admin/chefs", label: "Chefs" },
    { href: "/admin/orders", label: "Pedidos" },
  ];

  return (
    <div className="min-h-screen bg-white text-gray-800 flex">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-60 bg-gray-100 border-r border-gray-200 p-4 sticky top-0 h-screen">
        <div className="mb-8">
          <h1 className="font-serif text-lg text-gray-800">Admin</h1>
          <p className="text-xs text-gray-500 mt-1">Sabores do Mar</p>
        </div>
        
        <nav className="flex flex-col gap-1 flex-1">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-gray-200 transition-colors"
            >
              {label}
            </Link>
          ))}
        </nav>
        
        {/* Botão logout no final da sidebar */}
        <div className="mt-auto pt-4 border-t border-gray-200">
          <Link
            href="/auth/logout"
            className="px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
          >
            <span>🚪</span> Sair
          </Link>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-auto">
        {/* Mobile navbar */}
        <nav className="md:hidden flex overflow-x-auto gap-2 px-3 py-2 bg-gray-100 border-b border-gray-200">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs bg-gray-200 text-gray-600"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/auth/logout"
            className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs bg-red-100 text-red-600"
          >
            Sair
          </Link>
        </nav>
        {children}
      </main>
    </div>
  );
}