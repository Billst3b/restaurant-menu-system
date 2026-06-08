"use client";

import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const supabase = getSupabaseClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    if (!email || !password) {
      setError("Preencha o email e a password");
      return;
    }
    setLoading(true);
    setError("");

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError("Email ou password incorrectos");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/me");
      if (!res.ok) throw new Error("Perfil não encontrado");
      const profile = await res.json();

      if (profile?.role === "ADMIN") {
        router.push("/admin");
      } else if (profile?.role === "CHEF") {
        router.push("/kitchen");
      } else if (profile?.role === "WAITER") {
        router.push("/waiter/dashboard");
      } else {
        setError("Perfil sem permissão atribuída. Contacte o administrador.");
      }
    } catch {
      setError("Erro ao carregar perfil. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-gray-800 rounded-3xl p-8">
        <h1 className="font-serif text-2xl text-amber-400 text-center mb-1">
          QR Menu
        </h1>
        <p className="text-xs text-gray-500 text-center mb-8">Portal de staff</p>

        <div className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-400 outline-none focus:border-amber-500"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !loading && handleLogin()}
            className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-400 outline-none focus:border-amber-500"
          />

          {error && (
            <p className="text-xs text-red-400 text-center bg-red-900/30 border border-red-800 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-amber-500 text-gray-900 font-bold py-3 rounded-xl text-sm hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            {loading ? "A entrar..." : "Entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}