// =============================================================================
// app/layout.tsx — Root Layout
// =============================================================================
// app/layout.tsx

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Menu Digital | QR Restaurant",
  description: "Sistema de menu digital via QR code",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt">
      <body className={inter.className}>{children}</body>
    </html>
  );
}

// =============================================================================
// app/auth/login/page.tsx — Página de login
// =============================================================================

// app/auth/login/page.tsx
"use client";

import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

function LoginPage() {
  const supabase = getSupabaseClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    setLoading(true);
    setError("");
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError("Email ou password incorrectos");
      setLoading(false);
      return;
    }

    // Redirecionar conforme o role
    const profile = await fetch("/api/me").then((r) => r.json());
    if (profile?.role === "ADMIN") router.push("/admin");
    else router.push("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#0C0B09] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#161410] border border-white/[0.07] rounded-3xl p-8">
        <h1 className="font-serif text-2xl text-amber-400 text-center mb-1">
          🍽️ QR Menu
        </h1>
        <p className="text-xs text-stone-500 text-center mb-8">Portal de staff</p>

        <div className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-stone-800 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-stone-200 placeholder:text-stone-600 outline-none focus:border-amber-700/40"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            className="w-full bg-stone-800 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-stone-200 placeholder:text-stone-600 outline-none focus:border-amber-700/40"
          />
          {error && <p className="text-xs text-red-400 text-center">{error}</p>}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-amber-500 text-stone-900 font-bold py-3 rounded-xl text-sm disabled:opacity-50"
          >
            {loading ? "A entrar..." : "Entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;

// =============================================================================
// app/api/me/route.ts — Obter profile actual
// =============================================================================

// app/api/me/route.ts
import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";

async function GET() {
  const profile = await getProfile();
  if (!profile) return NextResponse.json(null, { status: 401 });
  return NextResponse.json(profile);
}

// =============================================================================
// app/api/orders/[id]/route.ts — Buscar pedido completo (usado pelo Realtime)
// =============================================================================

// app/api/orders/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWaiter } from "@/lib/auth";

async function GETOrder(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await requireWaiter();
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      table: true,
      items: {
        include: {
          menuItem: { select: { name: true, price: true } },
          customizations: {
            include: { ingredient: { select: { name: true } } },
          },
        },
      },
    },
  });
  if (!order) return NextResponse.json(null, { status: 404 });
  return NextResponse.json(order);
}

// =============================================================================
// app/auth/callback/route.ts — Callback do Supabase Auth (magic link / OAuth)
// =============================================================================

// app/auth/callback/route.ts
import { NextResponse, NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function GETCallback(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
