import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Tentar encontrar o perfil
    let profile = await prisma.profile.findUnique({ where: { id: user.id } });

    // Auto-criar se não existir (segurança para utilizadores criados via Supabase Auth diretamente)
    if (!profile && user.email) {
      const role = (user.user_metadata?.role as Role) ?? "WAITER";
      try {
        profile = await prisma.profile.create({
          data: { id: user.id, email: user.email, role },
        });
      } catch {
        // Pode ter sido criado em race condition — tentar buscar novamente
        profile = await prisma.profile.findUnique({ where: { id: user.id } });
      }
    }

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: user.id,
      email: user.email,
      role: profile.role,
    });
  } catch (error) {
    console.error("API /me error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}