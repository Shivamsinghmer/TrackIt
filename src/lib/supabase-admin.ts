import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. SERVER ONLY — never import this into a client component.
 *
 * Needed because match notifications have to email the *other* reporter, and an
 * address lives in `auth.users`, which PostgREST does not expose at all. The
 * publishable key cannot reach it under any RLS policy.
 *
 * Returns null when the key isn't configured so notifications degrade to a
 * no-op instead of breaking report submission.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Resolves a user's email via the admin API. Null if unavailable. */
export async function getUserEmail(userId: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data?.user?.email) return null;
  return data.user.email;
}
