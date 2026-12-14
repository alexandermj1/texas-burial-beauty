import { staffCaller } from '../_shared/callerAccess.ts';
// Generates a filled contract PDF (Listing Agreement or POA) by overlaying seller
// data directly onto the template blanks, and returns a signing URL (LA) or a
// download link (POA). Also appends a plain-text "Seller Information Sheet" as a
// tamper-check reference page.
import { createClient } from 'npm:@supabase/supabase-js@2.45.0';
import { buildFilledPdf, type FillData } from '../_shared/contract-fill.ts';
import { buildAffidavitPdf, buildSpousalConsentPdf, buildJointPoaPdf } from '../_shared/affidavit-heirship.ts';
import { contactFor, nameKey } from '../_shared/questionnaire-contacts.ts';
import { missingFromPdf, missingInputs, otherOwners, pdfText, sameParty, type ExpectedFill } from '../_shared/preparedCheck.ts';
import { formatPlotDescription } from '../_shared/plot-description.ts';
import { isInternalCall } from '../_shared/internal-auth.ts';
import { correctedAgreementEmail, repairedUnsignedAgreement } from '../_shared/agreementContactCorrection.ts';


const KINDS = ['listing_agreement', 'poa', 'affidavit_heirship', 'spousal_consent'] as const;
type Kind = typeof KINDS[number];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

async function fetchTemplate(
  svc: ReturnType<typeof createClient>,
  kind: 'listing_agreement' | 'poa',
  currentFees = false,
): Promise<Uint8Array> {
  const file = kind === 'poa' ? 'poa-template.pdf' : (currentFees ? 'listing-agreement-current.pdf' : 'listing-agreement-template.pdf');
  const { data, error } = await svc.storage.from('contracts').download(`_templates/${file}`);
  if (error || !data) throw new Error(`Could not fetch contract template: ${error?.message ?? 'missing'}`);
  const buf = new Uint8Array(await data.arrayBuffer());
  const header = new TextDecoder().decode(buf.slice(0, 5));
  if (header !== '%PDF-') throw new Error('Template is not a valid PDF');
  return buf;
}


Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { submission_id, kind, overrides = {} } = await req.json();
    if (!submission_id || !KINDS.includes(kind)) {
      return new Response(JSON.stringify({ error: 'bad request' }), { status: 400, headers: corsHeaders });
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const svc = createClient(SUPABASE_URL, SERVICE_KEY);
    const internal = isInternalCall(req);
    const asUser = createClient(SUPABASE_URL, SERVICE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = internal ? { data: { user: null } } : await asUser.auth.getUser();
    if (!internal && !userData.user) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });
    }
    // Signing in is not enough: only team members may prepare or send customer paperwork.
    if (!internal && !(await staffCaller(req))) return new Response(JSON.stringify({ error: 'Team members only' }), { status: 403, headers: corsHeaders });

    const { data: sub, error: subErr } = await svc
      .from('contact_submissions').select('*').eq('id', submission_id).maybeSingle();
    if (subErr || !sub) throw subErr ?? new Error('submission not found');

    // Contact-only repair bypasses all quote/roster recomputation: preserve the exact agreement the seller reviewed.
    if (overrides.contact_email_only === true || overrides.repair_unsigned === true) {
      if (!internal) {
        const { data: roles } = await svc.from('user_roles').select('role').eq('user_id', userData.user?.id);
        if (!(roles ?? []).some(r => ['admin', 'staff'].includes(r.role))) throw new Error('Staff only');
      }
      if (kind !== 'listing_agreement' || !/^[0-9a-f-]{36}$/i.test(String(overrides.contract_id ?? ''))) throw new Error('An existing listing agreement is required');
      const { data: c, error: ce } = await svc.from('contracts').select('*').eq('id', overrides.contract_id).eq('submission_id', submission_id).is('deleted_at', null).maybeSingle();
      if (ce || !c) throw new Error('Agreement not found');
      const fill = overrides.repair_unsigned === true ? repairedUnsignedAgreement(c, overrides.descriptive_patch ?? {}) : correctedAgreementEmail(c, sub.email);
      const template = await fetchTemplate(svc, 'listing_agreement', fill.listing_pricing_version === 'current');
      const pdf = await buildFilledPdf(template, 'listing_agreement', fill as FillData);
      const path = `${submission_id}/listing-agreement-contact-${crypto.randomUUID()}.pdf`;
      const { error: upload } = await svc.storage.from('contracts').upload(path, pdf, { contentType: 'application/pdf' });
      if (upload) throw upload;
      const { data: updated, error: update } = await svc.from('contracts').update({ fill_data: fill, filled_pdf_path: path }).eq('id', c.id).is('signed_at', null).is('countersigned_at', null).is('notarized_at', null).is('completed_at', null).in('status', ['draft', 'sent', 'viewed']).eq('filled_pdf_path', c.filled_pdf_path).select('id,fill_data,status,sign_token').maybeSingle();
      if (update || !updated) throw new Error('Agreement changed during correction; stopped without overwriting it');
      return new Response(JSON.stringify({ ok: true, contract_id: updated.id, contract: { id: updated.id, status: updated.status, fill_data: updated.fill_data }, pdf_path: path, contact_corrected: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Refresh only the signing capability, never regenerate/reprice the document.
    if (overrides.refresh_signing_link === true) {
      if (!internal) {
        const { data: roles } = await svc.from('user_roles').select('role').eq('user_id', userData.user?.id);
        if (!(roles ?? []).some(r => ['admin', 'staff'].includes(r.role))) throw new Error('Staff only');
      }
      if (!/^[0-9a-f-]{36}$/i.test(String(overrides.contract_id ?? ''))) throw new Error('Contract id required');
      const { data: c } = await svc.from('contracts').select('*').eq('id', overrides.contract_id).eq('submission_id', submission_id).is('deleted_at', null).maybeSingle();
      if (!c || c.kind !== kind || !['draft', 'sent', 'viewed'].includes(c.status) || c.signed_at || c.notarized_at || c.completed_at || c.countersigned_at) throw new Error('Only active unsigned contracts can have their signing link refreshed');
      if (!c.filled_pdf_path) throw new Error('Prepared PDF missing; repair the document before sending');
      const valid = c.sign_token && (!c.sign_token_expires_at || new Date(c.sign_token_expires_at) > new Date());
      if (valid) return new Response(JSON.stringify({ ok: true, contract_id: c.id, sign_token: c.sign_token, pdf_path: c.filled_pdf_path }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
      let updateQuery = svc.from('contracts').update({ sign_token: token, sign_token_expires_at: new Date(Date.now() + 30 * 86400000).toISOString() }).eq('id', c.id).is('signed_at', null).is('notarized_at', null).is('completed_at', null).is('countersigned_at', null).in('status', ['draft', 'sent', 'viewed']);
      updateQuery = c.sign_token ? updateQuery.eq('sign_token', c.sign_token) : updateQuery.is('sign_token', null);
      const { data: saved, error } = await updateQuery.select('id,sign_token,filled_pdf_path').maybeSingle();
      if (error || !saved) throw new Error('Contract changed while refreshing the link; nothing was sent');
      return new Response(JSON.stringify({ ok: true, contract_id: saved.id, sign_token: saved.sign_token, pdf_path: saved.filled_pdf_path }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Merge duplicate submissions by email: the selected row (visible "primary"
    // after dedup) may be missing the quote we sent on a sibling row. Fill any
    // null/empty field from whichever duplicate has it so the contract picks
    // up quote_amount, cemetery_retail, listing_tier, etc.
    // The property itself is NEVER merged: the same seller can list two
    // different plots (or the same plot typed differently), and borrowing the
    // sibling row's section/lot printed the wrong property on the paperwork.
    const NEVER_MERGE = new Set([
      'plot_description', 'section', 'lawn', 'spaces', 'space_numbers',
      'plot_count', 'cemetery', 'cemetery_city',
    ]);
    if (sub.email) {
      const { data: sibs } = await svc
        .from('contact_submissions').select('*').eq('email', sub.email);
      for (const s of sibs ?? []) {
        if ((s as any).id === (sub as any).id) continue;
        for (const [k, v] of Object.entries(s as any)) {
          if (NEVER_MERGE.has(k)) continue;
          if ((sub as any)[k] == null || (sub as any)[k] === '') (sub as any)[k] = v;
        }
      }
    }

    let transferFee: number | null = sub.transfer_fee_amount ?? null;
    let cemeteryCity: string | null = null;
    if (sub.cemetery) {
      const { data: cem } = await svc
        .from('texas_cemeteries').select('transfer_fee, city').ilike('name', sub.cemetery).maybeSingle();
      if (cem?.transfer_fee != null) transferFee = Number(cem.transfer_fee);
      cemeteryCity = cem?.city ?? null;
    }

    // Authorized minimum = the quoted price we actually sent the seller (what they accepted).
    // Fall back to list_price / retail only when no quote exists on the submission.
    const authMinTotal = Number(
      overrides.authorized_min_total ??
      sub.quote_amount ??
      sub.list_price ??
      sub.cemetery_retail ??
      0,
    );
    // Prefer explicit plot_count, then fall back to `spaces` (many submissions store the plot
     // count there and leave plot_count null). Also honour an admin override from the review dialog.
     const plots = Number(
       overrides.plot_count ?? sub.plot_count ?? sub.spaces ?? 1,
     ) || 1;

    // The plot description an admin typed on the quote / listing agreement is
    // the controlling wording — it is stored on the submission and reused
    // verbatim on every later document. Only fall back to parsing the raw
    // section/lot fields when nobody has written one.
    const adminPlotDescription = typeof overrides.plot_description === 'string' && overrides.plot_description.trim()
      ? overrides.plot_description.trim()
      : (typeof sub.plot_description === 'string' && sub.plot_description.trim() ? sub.plot_description.trim() : '');
    if (
      typeof overrides.plot_description === 'string' && overrides.plot_description.trim() &&
      overrides.plot_description.trim() !== (sub.plot_description ?? '')
    ) {
      await svc.from('contact_submissions')
        .update({ plot_description: overrides.plot_description.trim() })
        .eq('id', submission_id);
    }
    const plotDescription = adminPlotDescription ||
      formatPlotDescription({ section: sub.section, lawn: sub.lawn, spaces: sub.spaces, space_numbers: sub.space_numbers });
    const plotDescriptionNoCount = adminPlotDescription ||
      formatPlotDescription({ section: sub.section, lawn: sub.lawn, space_numbers: sub.space_numbers });

    // County/State for the Interment Property: default to the cemetery's city + TX
    // (admin can override in the review dialog). Never mix the seller's own address here.
    const cemLocationCity = cemeteryCity ?? sub.cemetery_city ?? '';
    const defaultCountyState = cemLocationCity ? `${cemLocationCity}, TX` : '';


    // Everything the seller told us in the family-tree questionnaire — the POA
    // is now built entirely from this, so nothing is left blank for them to fill.
    const ownership = (sub.ownership_answers ?? {}) as Record<string, unknown>;
    const people = Array.isArray(ownership.people) ? ownership.people as Record<string, string>[] : [];
    const spouseOnRoster = people.find((p) => p.role === 'spouse')?.name;
    const affiant = overrides.seller_name ?? sub.name ?? '';

    const rawPrincipal = String(
      overrides.seller_name ??
      (Array.isArray(overrides.joint_names) ? (overrides.joint_names as string[])[0] : '') ??
      sub.name ?? '',
    );
    // Always print the full legal name the seller gave us in the questionnaire
    // ("David Allan Cline"), not the short name on the enquiry ("David Cline").
    // The very last step of the family tree asks each signer for their name
    // exactly as it reads on their ID ("Darla Jo Goolishian"). That answer is
    // authoritative and must beat the friendly/nickname spelling we hold on the
    // roster ("Darla (Jordan) Goolishian") — otherwise the printed POA carries a
    // name that does not match the signer's identification.
    const legalByKey: Record<string, string> = {};
    {
      const v2 = (ownership.v2 ?? {}) as Record<string, unknown>;
      const contacts = (v2.contacts ?? {}) as Record<string, { legal?: string }>;
      for (const [k, c] of Object.entries(contacts)) {
        const legal = String(c?.legal ?? '').trim();
        if (legal) legalByKey[nameKey(k)] = legal;
      }
      // "Who holds the power of attorney" also collects the agent's legal name.
      const signerPoa = (v2.signerPoa ?? {}) as Record<string, { n?: string }>;
      for (const [k, s] of Object.entries(signerPoa)) {
        const n = String(s?.n ?? '').trim();
        if (n && !legalByKey[nameKey(n)]) legalByKey[nameKey(n)] = n;
      }
    }
    const rosterNames = [
      ...people.map((p) => p.name),
      ...(Array.isArray((sub as Record<string, unknown>).ownership_roster)
        ? ((sub as Record<string, unknown>).ownership_roster as Record<string, string>[]).map((p) => p.name)
        : []),
      ...(() => {
        const v2 = (ownership.v2 ?? {}) as Record<string, unknown>;
        const deed = Array.isArray(v2.deed) ? v2.deed as Record<string, string>[] : [];
        return [...deed.map((d) => d.n), ...Object.values(legalByKey)];
      })(),
    ].filter((n) => typeof n === 'string' && n.trim());
    const nameWords = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    const fullName = (n: string) => {
      const key = nameKey(n);
      if (legalByKey[key]) return legalByKey[key];
      const hits = rosterNames
        // A nickname in brackets is never part of a legal name.
        .map((c) => c.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim())
        .filter((c) => nameKey(c) === key)
        // Only a fuller form of the SAME name may replace it (it must contain every word asked
        // for). A different spelling held on an older roster — "Lyn" for a corrected "Lynn" —
        // used to win here and print the name we had already been told was wrong.
        .filter((c) => { const have = nameWords(c); return nameWords(n).every((w) => have.includes(w) || (w.length === 1 && have.some((h) => h.startsWith(w)))); });
      // Prefer the most complete spelling (middle names included).
      return hits.sort((a, b) => b.trim().length - a.trim().length)[0] ?? n;
    };

    // A value typed by a member of staff in the "check or edit this document"
    // dialog is final: it must print exactly as typed, never be re-resolved
    // against the roster or the questionnaire. Without this, an edited name was
    // silently swapped back for the "most complete" spelling we held on file,
    // so the saved edit was visible in the dialog but absent from the PDF.
    const manualEdit = overrides.manual_edit === true;
    const principalName = manualEdit && String(overrides.seller_name ?? '').trim()
      ? String(overrides.seller_name).trim()
      : fullName(rawPrincipal);
    const sellerContact = contactFor(ownership, principalName);
    const recordContactIsSigner = kind !== 'poa' || !String(sub.name ?? '').trim() || sameParty(principalName, sub.name)
      || (Array.isArray(overrides.joint_names) && (overrides.joint_names as string[]).some((n) => sameParty(n, sub.name)));

    // A submission can require one POA per signer. Keep each person's document
    // in its own contract row instead of letting the next generated POA replace
    // the previous person's PDF.
    const principalKey = kind === 'poa' ? nameKey(principalName) : '';

    const fill: FillData = {
      seller_name: principalName || (sub.name ?? ''),
      co_owner_name: overrides.co_owner_name ?? sub.deed_owner_names ?? '',
      // The signer writes their own address on the Power of Attorney in front of
      // the notary, so we never pre-print one there. Other documents keep using
      // whatever address we hold.
      // POAs are normally left blank for the signer to complete in front of the
      // notary — unless staff deliberately typed an address in the edit dialog,
      // in which case their entry is printed.
      address: kind === 'poa' && !(manualEdit && String(overrides.address ?? '').trim())
        ? '' : (overrides.address || sellerContact.address || ''),
      city_state_zip: kind === 'poa' && !(manualEdit && String(overrides.city_state_zip ?? '').trim())
        ? '' : (overrides.city_state_zip || sellerContact.city_state_zip || ''),
      // The record's phone and email belong to the seller. Another signer's Power of Attorney
      // shows that signer's own details when we hold them, never the seller's as if theirs.
      phone: overrides.phone || sellerContact.phone || (recordContactIsSigner ? sub.phone : '') || '',
      email: overrides.email || sellerContact.email || (recordContactIsSigner ? sub.email : '') || '',
      cemetery: overrides.cemetery ?? sub.cemetery ?? '',
      // POAs never carry a county: our stored county is frequently wrong, and the
      // acknowledgment county must be where the signing happens, not the cemetery.
      county_state: kind === 'poa' ? '' : (overrides.county_state ?? defaultCountyState),
      plot_count: overrides.plot_count ?? sub.plot_count ?? sub.spaces ?? '',
      // The POA must describe the property exactly as the quote / listing
      // agreement does, so a later edit to that wording flows through here too.
      plot_description: kind === 'poa' ? (plotDescriptionNoCount || plotDescription) : plotDescription,

      authorized_min_total: authMinTotal || undefined,
      authorized_min_per_plot: Number(overrides.authorized_min_per_plot) ||
        (authMinTotal ? Math.round(authMinTotal / plots) : undefined),
      listing_option: overrides.listing_option ?? sub.listing_tier ?? sub.listing_option ?? 'Starter',
      // Preserve the fee generation for signing refreshes; never reprice old quotes.
      listing_pricing_version: !sub.quote_sent_at || sub.quote_sent_at >= '2026-10-10T12:46:30Z' ? 'current' : 'legacy',
      quote_amount: Number(sub.quote_amount ?? 0) || undefined,
      retail_price: Number(sub.cemetery_retail ?? 0) || undefined,
      transfer_fee: transferFee ?? undefined,
    };

    // A deed that names only the seller must not print the seller again as a "co-owner".
    fill.co_owner_name = otherOwners(fill.co_owner_name, fill.seller_name);
    if (kind === 'affidavit_heirship') (fill as unknown as Record<string, unknown>).blank_by_design = true;

    // What this document is about to print — the single source for "is the saved copy still current?".
    const jointList = kind === 'poa' && Array.isArray(overrides.joint_names)
      ? (overrides.joint_names as string[]).filter(Boolean).slice(0, 2) : [];
    const expected: ExpectedFill = {
      names: jointList.length > 1
        ? jointList.map((n) => (manualEdit ? String(n).trim() : fullName(n)))
        : [fill.seller_name],
      plot: String(fill.plot_description ?? ''),
      cemetery: String(fill.cemetery ?? ''),
    };
    // dry_run: report what would be printed without building, saving or replacing anything.
    if (overrides.dry_run === true) {
      return new Response(JSON.stringify({ ok: true, dry_run: true, expected, missing: missingInputs(kind, expected) }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (kind === 'poa' || kind === 'listing_agreement') {
      const lacking = missingInputs(kind, expected);
      if (lacking.length) throw new Error(`This document cannot be prepared yet: the record is missing ${lacking.join(' and ')}. Nothing was saved or replaced.`);
    }

    let filled: Uint8Array;
    if (kind === 'affidavit_heirship') {
      // Same rule as the POA: the legal spelling and the address the seller gave
      // in the questionnaire win over the short name on the enquiry.
      const affiantName = fullName(affiant);
      const affiantContact = contactFor(ownership, affiantName);
      filled = await buildAffidavitPdf({
        county: overrides.county ?? cemLocationCity ?? '',
        affiant_name: affiantName,
        affiant_address: [overrides.address, overrides.city_state_zip].filter(Boolean).join(', ') ||
          [affiantContact.address, affiantContact.city_state_zip].filter(Boolean).join(', '),
        affiant_relationship: overrides.affiant_relationship ?? sub.relationship_to_owner ?? '',
        affiant_is_heir: overrides.affiant_is_heir ?? true,
        decedent_name: overrides.decedent_name ?? sub.deed_owner_names ?? '',
        // Only people who actually inherit FROM the decedent belong in the heir
        // table. A spouse of an heir (e.g. the seller's wife) holds a right of
        // interment and consents separately — she is not an heir of the decedent
        // and must not be sworn to as one.
        heirs: overrides.heirs ?? people
          .filter((p) => p.role === 'heir' || p.role === 'co_owner')
          .filter((p) => !/husband or wife of|spouse of (?!.*deed)/i.test(p.relationship ?? ''))
          .map((p) => {
            const n = fullName(p.name);
            const c = contactFor(ownership, n);
            return {
              name: n,
              relationship: p.relationship ?? '',
              address: p.address || [c.address, c.city_state_zip].filter(Boolean).join(', '),
            };
          }),
        surviving_spouse: overrides.surviving_spouse ?? (spouseOnRoster ? fullName(spouseOnRoster) : ''),
        cemetery: overrides.cemetery ?? sub.cemetery ?? '',
        cemetery_city: cemLocationCity,
        plot_description: plotDescriptionNoCount,
        spaces: sub.spaces ?? '',
        include_spouse_page: overrides.include_spouse_page ?? ownership.spouse === 'yes',
      });
    } else if (kind === 'spousal_consent') {
      filled = await buildSpousalConsentPdf({
        county: overrides.county ?? cemLocationCity ?? '',
        spouse_name: fullName(String(overrides.spouse_name ?? spouseOnRoster ?? overrides.seller_name ?? '')),
        owner_name: fullName(String(overrides.owner_name ?? sub.deed_owner_names ?? sub.name ?? '')),
        cemetery: overrides.cemetery ?? sub.cemetery ?? '',
        cemetery_city: cemLocationCity,
        plot_description: plotDescriptionNoCount,
        spaces: sub.spaces ?? '',
      });

    } else if (kind === 'poa' && Array.isArray(overrides.joint_names) && overrides.joint_names.filter(Boolean).length > 1) {
      // A married couple signing one instrument instead of one POA each.
      const jointNames = (overrides.joint_names as string[]).filter(Boolean).slice(0, 2)
        // Staff-typed names print exactly as typed.
        .map((n) => (manualEdit ? String(n).trim() : fullName(n)));
      // Remember this on the contract so every later regeneration (the seller's
      // sign page, the notary packet) rebuilds the JOINT document, not the
      // single-signer template.
      (fill as Record<string, unknown>).joint_names = jointNames;
      fill.seller_name = jointNames.join(' & ');
      filled = await buildJointPoaPdf({
        // No county on a POA — the notary fills in the county of signing.
        county: '',
        county_state: '',
        // Left blank on purpose: each principal fills in their own address when
        // they sign the joint Power of Attorney before the notary.
        principals: jointNames.map((n) => ({ name: n, address: '' })),

        cemetery: overrides.cemetery ?? sub.cemetery ?? '',
        cemetery_city: cemLocationCity,
        // Same wording as the quote / listing agreement.
        plot_description: plotDescriptionNoCount || plotDescription,
        spaces: adminPlotDescription ? '' : (sub.spaces ?? ''),
        // The data sheet still shows the plot count even when the description
        // already spells out the spaces.
        plot_count: fill.plot_count ?? '',


        phone: fill.phone,
        email: fill.email,
      });

    } else if (kind === 'poa') {
      // Single-signer POA is now typeset from the same shared builder as the
      // joint one (no scanned template), so both forms carry identical terms.
      filled = await buildJointPoaPdf({
        principals: [{ name: fill.seller_name, address: '' }],
        cemetery: overrides.cemetery ?? sub.cemetery ?? '',
        cemetery_city: cemLocationCity,
        plot_description: plotDescriptionNoCount || plotDescription,
        spaces: adminPlotDescription ? '' : (sub.spaces ?? ''),
        plot_count: fill.plot_count ?? '',
        phone: fill.phone,
        email: fill.email,
      });
    } else {
      const templateBytes = await fetchTemplate(svc, 'listing_agreement', fill.listing_pricing_version === 'current');
      filled = await buildFilledPdf(templateBytes, 'listing_agreement', fill);
    }

    // Read the finished PDF back before it replaces anything: a Power of Attorney that does not
    // print the signer, the cemetery and the property is never saved, linked or emailed.
    if (kind === 'poa') {
      const absent = missingFromPdf(await pdfText(filled), expected);
      if (absent.length) throw new Error(`The prepared Power of Attorney did not print ${absent.join('; ')}. Nothing was saved or replaced.`);
    }

    // The name must be unique per document. It used to be the clock time alone, so POAs prepared
    // for several signers in the same instant overwrote one another and every signer's row ended
    // up pointing at one person's PDF.
    const path = `${submission_id}/${kind}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.pdf`;
    const { error: upErr } = await svc.storage
      .from('contracts')
      .upload(path, filled, { contentType: 'application/pdf', upsert: false });
    if (upErr) throw upErr;

    // Both the Listing Agreement and the Power of Attorney get a signing token.
    // The LA uses it for a full e-sign session; the POA uses it for a lightweight
    // "confirm your mailing address" page that then emails the seller a notary-ready packet.
    //
    // IMPORTANT: if this document already exists we KEEP the existing signing
    // token (and its sent status). Rotating the token on every regeneration
    // silently invalidated links we had already emailed — sellers landed on
    // "Link not valid".
    const { data: existing } = await svc
      .from('contracts')
      .select('id, sign_token, sign_token_expires_at, status, sent_at, signed_at')
      .eq('submission_id', submission_id)
      .eq('kind', kind)
      .eq('principal_key', principalKey)
      .maybeSingle();

    const existingTokenUsable =
      !!existing?.sign_token &&
      existing.status !== 'void' &&
      (!existing.sign_token_expires_at || new Date(existing.sign_token_expires_at) > new Date());

    const signToken = existingTokenUsable
      ? (existing!.sign_token as string)
      : crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');

    // Keep "sent" (or later) states — regenerating the PDF for an already-sent
    // agreement must not knock it back to draft in the contracts panel.
    const keepStatus =
      existing && ['sent', 'viewed', 'signed', 'countersigned', 'completed'].includes(String(existing.status))
        ? (existing.status as string)
        : 'draft';

    // There is a unique constraint on (submission_id, kind), so regenerating a
    // document must update the existing row rather than insert a second one.
    const row = {
      submission_id,
      kind,
      status: keepStatus,
      sign_token: signToken,
      sign_token_expires_at: existingTokenUsable
        ? (existing!.sign_token_expires_at as string | null)
        : new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
      // Remember that these values were typed by staff, so a later resync or a
      // cemetery/location change rebuilds the document with their wording intact.
      fill_data: manualEdit ? { ...fill, manual_edit: true } : fill,
      filled_pdf_path: path,
      created_by: userData.user?.id ?? null,
      principal_key: principalKey,
    };

    const SELECT_COLS = 'id, kind, status, signature_name, fill_data, signed_at, notarized_at, completed_at, countersigned_at, sign_token, principal_key';
    const { data: inserted, error: insErr } = await svc.from('contracts')
      .upsert(row, { onConflict: 'submission_id,kind,principal_key' })
      .select(SELECT_COLS)
      .single();
    if (insErr) throw insErr;

    // ---- Supersede older copies of the same document -------------------
    // Editing a prepared document (fixing a name, merging two POAs into one
    // joint POA, correcting the plot description) used to leave the previous
    // version live, so the seller's document page kept showing the old PDF.
    // Any earlier, unsigned copy of the same kind that covers one of the same
    // people — or the exact row the admin was editing — is voided here.
    try {
      const newKeys = new Set(
        (kind === 'poa' && Array.isArray((fill as Record<string, unknown>).joint_names)
          ? ((fill as Record<string, unknown>).joint_names as string[])
          : [fill.seller_name])
          .map((n) => nameKey(n)).filter(Boolean),
      );
      const supersedeId = typeof overrides.supersede_contract_id === 'string'
        ? overrides.supersede_contract_id
        : null;

      const { data: siblings } = await svc.from('contracts')
        .select('id, status, principal_key, fill_data, signed_at, notarized_at, completed_at')
        .eq('submission_id', submission_id)
        .eq('kind', kind);

      const staleIds = (siblings ?? []).filter((c) => {
        const cid = c.id as string;
        if (cid === (inserted?.id as string)) return false;
        if (['signed', 'notarized', 'completed', 'void'].includes(String(c.status))) return false;
        if (c.signed_at || c.notarized_at || c.completed_at) return false;
        if (supersedeId && cid === supersedeId) return true;
        const f = (c.fill_data ?? {}) as Record<string, unknown>;
        const theirs = [
          ...(Array.isArray(f.joint_names) ? f.joint_names as string[] : []),
          String(f.seller_name ?? ''),
          String(c.principal_key ?? ''),
        ].map((n) => nameKey(n)).filter(Boolean);
        return theirs.some((k) => newKeys.has(k));
      }).map((c) => c.id as string);

      if (staleIds.length) {
        await svc.from('contracts').update({ status: 'void' }).in('id', staleIds);
      }
    } catch (e) {
      console.error('supersede older contracts failed', e);
    }




    const { data: signedUrl } = await svc.storage.from('contracts').createSignedUrl(path, 60 * 60 * 24);

    // Note: la_issued_at is intentionally NOT set here — generating a draft does
    // not mean the seller has received it. That flag is set in send-contract-link
    // once the signing link is actually emailed.

    return new Response(JSON.stringify({
      ok: true, sign_token: signToken, contract_id: inserted?.id ?? existing?.id ?? null,
      pdf_url: signedUrl?.signedUrl ?? null, pdf_path: path,
      contract: inserted ?? null,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('generate-contract error', err);
    return new Response(JSON.stringify({ error: String((err as Error).message ?? err) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
