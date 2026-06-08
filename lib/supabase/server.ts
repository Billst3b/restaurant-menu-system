import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/supabase";

export function createClient() {
  // Next.js 15: cookies() retorna uma Promise — usar cache()
  // para garantir que é resolvida uma vez por request
  const cookieStorePromise = cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        async get(name: string) {
          const store = await cookieStorePromise;
          return store.get(name)?.value;
        },
        async set(name: string, value: string, options: CookieOptions) {
          try {
            const store = await cookieStorePromise;
            store.set({ name, value, ...options });
          } catch {
            // Ignorar erros em Server Components (só funciona em Route Handlers/Actions)
          }
        },
        async remove(name: string, options: CookieOptions) {
          try {
            const store = await cookieStorePromise;
            store.set({ name, value: "", ...options });
          } catch {}
        },
      },
    }
  );
}

export function createAdminClient() {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        get: () => undefined,
        set: () => {},
        remove: () => {},
      },
    }
  );
}