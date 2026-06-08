import { requireWaiter } from "@/lib/auth";
import Link from "next/link";

export default async function WaiterLayout({ children }: { children: React.ReactNode }) {
  await requireWaiter();

  return (
    <div className="min-h-screen bg-white">
      {children}
      <nav className="fixed bottom-0 left-0 right-0 bg-gray-100 border-t flex justify-around py-2">
        <Link href="/waiter/dashboard" className="flex flex-col items-center px-4 py-1 text-gray-600">
          <span className="text-xl">📋</span>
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