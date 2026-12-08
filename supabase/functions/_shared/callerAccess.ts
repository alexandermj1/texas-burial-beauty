// Shared caller checks for edge functions. Gateway JWT verification is off for
// most functions, so every staff-only or scheduled entry point must prove its
// caller here: the service-role key (internal automation), a signed-in team
// member holding a staff role, or the per-job scheduler secret.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { bearer, isInternalCall } from "./internal-auth.ts";

export const STAFF_ROLES = ["admin", "staff"];

export type Caller = { internal: boolean; userId: string | null; email: string | null; roles: string[] };

// deno-lint-ignore no-explicit-any
let cached: any = null;
const service = () => cached ??= createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

/** The internal automation or a signed-in team member with one of `roles`; otherwise null. */
export async function staffCaller(req: Request, roles: string[] = STAFF_ROLES): Promise<Caller | null> {
  if (isInternalCall(req)) return { internal: true, userId: null, email: null, roles: [] };
  const token = bearer(req);
  if (!token) return null;
  try {
    const db = service();
    const { data } = await db.auth.getUser(token);
    const user = data?.user;
    if (!user) return null;
    const { data: rows } = await db.from("user_roles").select("role").eq("user_id", user.id).in("role", roles);
    if (!rows?.length) return null;
    return { internal: false, userId: user.id, email: user.email ?? null, roles: rows.map((r: { role: string }) => r.role) };
  } catch {
    return null;
  }
}

/** True when the scheduler presented this job's secret (automation_job_state.trigger_secret). */
export async function scheduledCaller(req: Request, job: string): Promise<boolean> {
  const supplied = req.headers.get("x-automation-secret");
  if (!supplied) return false;
  try {
    const { data } = await service().from("automation_job_state").select("trigger_secret").eq("job_name", job).maybeSingle();
    return !!data?.trigger_secret && supplied === data.trigger_secret;
  } catch {
    return false;
  }
}

export const forbidden = (headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ error: "Not authorised" }), { status: 403, headers: { ...headers, "Content-Type": "application/json" } });
