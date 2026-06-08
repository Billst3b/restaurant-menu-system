import { requireChef } from "@/lib/auth";
import Link from "next/link";

export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  await requireChef();

  return (
    <div className="min-h-screen bg-gray-100">
      {children}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around py-2">
        <Link href="/kitchen" className="flex flex-col items-center px-4 py-1 text-gray-600">
          <span className="text-xl">🍳</span>
          <span className="text-[9px]">Pedidos</span>
        </Link>
        <Link href="/auth/logout" className="flex flex-col items-center px-4 py-1 text-gray-600">
          <span className="text-xl">🚪</span>
          <span className="text-[9px]">Sair</span>
        </Link>
      </nav>
    </div>
  );
}