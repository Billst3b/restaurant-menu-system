import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 text-center">
      <div>
        <div className="text-6xl mb-4">🚫</div>
        <h1 className="text-xl font-bold text-white mb-2">Sem permissão</h1>
        <p className="text-gray-500 text-sm mb-6">Não tens acesso a esta página.</p>
        <Link href="/auth/login" className="px-6 py-3 bg-amber-500 text-gray-900 font-bold rounded-xl text-sm">
          Voltar ao login
        </Link>
      </div>
    </div>
  );
}