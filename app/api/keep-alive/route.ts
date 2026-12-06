import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Keep-alive ping, called by the Vercel schedule in vercel.json.
 * Supabase pauses free-tier projects after a week without activity, so this
 * runs a tiny read query twice a week. Protected by CRON_SECRET, which Vercel
 * sends as `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Plain client, no session: RLS may hide every row, but the query still
  // reaches Postgres, which is all that counts as activity.
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { error } = await supabase.from("bills").select("id").limit(1);
  if (error) {
    console.error("keep-alive query failed", error);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  return Response.json({ ok: true, at: new Date().toISOString() });
}
