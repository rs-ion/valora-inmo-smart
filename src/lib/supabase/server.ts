import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./config";

export async function createServerSupabaseClient() {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called inside a Server Component where setting cookies is ignored
        }
      },
    },
  });
}

export function createServiceOrAnonClient() {
  const { url, anonKey, serviceRoleKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured) return null;
  return createClient(url, serviceRoleKey || anonKey, {
    auth: { persistSession: false },
  });
}
