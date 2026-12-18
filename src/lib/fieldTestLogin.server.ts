import { createClient } from "@supabase/supabase-js";

/**
 * Test sign-in for the phone app while it is unpublished (owner's request, 18 Dec 2026).
 * It signs in as the owner's own account with no password, so it is fenced three ways:
 * only the development server answers it (a published or built site never does), only a
 * preview build of the phone app asks for it, and it switches itself off after TEST_LOGIN_UNTIL.
 */
export const TEST_LOGIN_UNTIL = "2027-01-31T23:59:59-06:00";
const OWNER_ID = "8c6be60c-cfea-4f0d-a9de-09a68bc0c0a5";

export function testLoginOpen(request: Request, now = new Date(), dev = import.meta.env.DEV): boolean {
  return dev === true && request.headers.get("App-Env") === "preview" && now.getTime() < Date.parse(TEST_LOGIN_UNTIL);
}

export async function testLoginSession() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(OWNER_ID);
  const email = user?.user?.email;
  if (userError || !email) throw new Error("Test account not found");
  const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  if (linkError || !link?.properties?.hashed_token) throw new Error(linkError?.message || "No sign-in link");
  const anon = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await anon.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (error || !data.session) throw new Error(error?.message || "No session");
  return { accessToken: data.session.access_token, refreshToken: data.session.refresh_token };
}
