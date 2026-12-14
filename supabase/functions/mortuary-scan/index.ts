// Phone photo upload for the mortuary visit page. A signed-in team member creates a 24-hour link
// for one mortuary; the phone holding it can only add photos to that mortuary — it reads nothing back.
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.119.0/cors';
import { z } from 'npm:zod@3.25.76';

const BUCKET = 'mortuary-files';
const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000;
const MAX_PHOTOS_PER_LINK = 60;
const KINDS = { card: 'Business card', mortuary: 'Mortuary', photo: 'Photo' } as const;
const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
const uuid = z.string().uuid();
const kind = z.enum(['card', 'mortuary', 'photo']);
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create_link'), mortuaryId: uuid }).strict(),
  z.object({ action: z.literal('validate'), token: tokenSchema }).strict(),
  z.object({ action: z.literal('prepare'), token: tokenSchema, photoId: uuid }).strict(),
  z.object({ action: z.literal('complete'), token: tokenSchema, photoId: uuid, kind }).strict(),
]);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
async function hashToken(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Not allowed' }, 405);
  try {
    const text = await req.text();
    if (text.length > 4000) return json({ error: 'Invalid request' }, 400);
    const parsed = schema.safeParse(JSON.parse(text));
    if (!parsed.success) return json({ error: 'Invalid request' }, 400);
    const body = parsed.data;
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const staff = async (userId: string) => {
      const { data, error } = await db.from('user_roles').select('role').eq('user_id', userId).in('role', ['admin', 'staff']);
      if (error) throw error;
      return !!data?.length;
    };

    if (body.action === 'create_link') {
      const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
      const { data: auth } = bearer ? await db.auth.getUser(bearer) : { data: { user: null } };
      if (!auth?.user) return json({ error: 'Please sign in to create a phone link.' }, 401);
      if (!(await staff(auth.user.id))) return json({ error: 'Team access required.' }, 403);
      const { data: m } = await db.from('mortuaries').select('id').eq('id', body.mortuaryId).is('deleted_at', null).maybeSingle();
      if (!m) return json({ error: 'Mortuary not found.' }, 404);
      const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
      const expiresAt = new Date(Date.now() + LINK_LIFETIME_MS).toISOString();
      const { error } = await db.from('mortuary_scan_links').insert({ token_hash: await hashToken(token), mortuary_id: m.id, created_by: auth.user.id, expires_at: expiresAt });
      if (error) throw error;
      return json({ token, expiresAt });
    }

    const { data: link, error: linkError } = await db.from('mortuary_scan_links').select('id,mortuary_id,created_by,created_at,expires_at,revoked_at').eq('token_hash', await hashToken(body.token)).maybeSingle();
    if (linkError) throw linkError;
    const expired = { error: 'This QR code has expired. Scan a fresh one from the visit page.' };
    if (!link || link.revoked_at || Date.parse(link.expires_at) <= Date.now()) return json(expired, 403);
    // A link stops working if the person who made it loses team access.
    if (!(await staff(link.created_by))) return json(expired, 403);
    const path = `${link.mortuary_id}/${'photoId' in body ? body.photoId : ''}.jpg`;

    if (body.action === 'validate') {
      const { data: m } = await db.from('mortuaries').select('name,city,brand').eq('id', link.mortuary_id).maybeSingle();
      return json({ valid: true, name: m?.name ?? 'Mortuary', city: m?.city ?? null, brand: m?.brand ?? 'texas' });
    }

    if (body.action === 'prepare') {
      const { count, error } = await db.from('mortuary_photos').select('id', { count: 'exact', head: true })
        .eq('mortuary_id', link.mortuary_id).eq('created_by', link.created_by).gte('created_at', link.created_at);
      if (error) throw error;
      if ((count ?? 0) >= MAX_PHOTOS_PER_LINK) return json({ error: 'Photo limit reached for this QR code. Scan a fresh one to continue.' }, 429);
      const { data, error: signError } = await db.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: false });
      if (signError || !data) throw signError || new Error('Upload link unavailable');
      return json({ path, uploadToken: data.token });
    }

    const { data: files, error: filesError } = await db.storage.from(BUCKET).list(link.mortuary_id, { search: `${body.photoId}.jpg`, limit: 2 });
    if (filesError) throw filesError;
    const file = (files ?? []).find((f) => f.name === `${body.photoId}.jpg`);
    const size = Number(file?.metadata?.size);
    if (!file || file.metadata?.mimetype !== 'image/jpeg' || !(size > 0 && size <= 15 * 1024 * 1024)) return json({ error: 'The photo has not finished uploading. Please try again.' }, 409);
    const { error: insertError } = await db.from('mortuary_photos').insert({ id: body.photoId, mortuary_id: link.mortuary_id, storage_path: path, caption: KINDS[body.kind], created_by: link.created_by });
    if (insertError && insertError.code !== '23505') throw insertError;
    return json({ saved: true });
  } catch (e) {
    console.error('mortuary-scan failed', e instanceof Error ? e.message : e);
    return json({ error: 'That did not go through. Keep this page open and try again.' }, 500);
  }
});
