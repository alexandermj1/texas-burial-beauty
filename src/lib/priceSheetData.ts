// One loader for the price sheet's records, shared by the price sheet screen and the email attachment,
// so a sheet attached to an email is built from exactly what the screen shows.
import { supabase } from "@/integrations/supabase/client";
import { buildSheetRow, sheetEligible, type SheetRow, type SheetRecord, type SheetDocument, type SheetContract, type SheetCemetery } from "@/lib/priceSheet";

// Every read is paginated and errors are explicit: never present a truncated sheet as complete.
async function readPages<T>(query: (start: number, end: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const result: T[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await query(start, start + 999);
    if (error) throw new Error(error.message);
    const page = (data || []) as T[];
    result.push(...page);
    if (page.length < 1000) return result;
  }
}

export async function loadPriceSheet(): Promise<{ rows: SheetRow[]; refs: Map<string, string> }> {
  const [submissions, directory, savedRefs] = await Promise.all([
    readPages<SheetRecord>((start, end) => supabase.from("contact_submissions")
      .select("id,name,email,source,customer_kind,cemetery,cemetery_city,lawn,section,space_numbers,property_type,plot_count,spaces,quote_amount,accepted_quote_amount,transfer_fee_amount,cemetery_retail,buyer_fees,quote_response,quote_responded_at,sold_at,closed_at,reserved_until,listing_live_at,la_signed_at,contracts_completed_at,documents_requested_at,documents_completed_at,ownership_answers,pipeline_stage_override,listing_number")
      .is("deleted_at", null).is("archived_at", null)
      .or("quote_response.eq.accepted,la_signed_at.not.is.null,listing_live_at.not.is.null,documents_completed_at.not.is.null,contracts_completed_at.not.is.null")
      .order("id").range(start, end)),
    readPages<SheetCemetery>((start, end) => supabase.from("texas_cemeteries").select("name,city,region,transfer_fee").is("deleted_at", null).order("id").range(start, end)),
    readPages<{ submission_id: string; ref: string }>((start, end) => supabase.from("price_sheet_refs").select("submission_id,ref").order("submission_id").range(start, end)),
  ]);
  const eligible = submissions.filter(sheetEligible);
  const groups = Array.from({ length: Math.ceil(eligible.length / 100) }, (_, index) => eligible.slice(index * 100, (index + 1) * 100).map(s => s.id));
  const [documentGroups, contractGroups] = await Promise.all([
    Promise.all(groups.map(ids => readPages<SheetDocument>((start, end) => supabase.from("submission_documents").select("submission_id,status,doc_code,document_type,label,person_name,manual_override,required_state,needs_notary,file_url,file_urls").is("deleted_at", null).in("submission_id", ids).order("id").range(start, end)))),
    Promise.all(groups.map(ids => readPages<SheetContract>((start, end) => (supabase.from("contracts") as any).select("id,submission_id,kind,status,signed_at,notarized_at,signer:fill_data->>principal_name").is("deleted_at", null).neq("status", "void").in("submission_id", ids).order("id").range(start, end)))),
  ]);
  const contractsById = new Map<string, SheetContract[]>();
  for (const c of contractGroups.flat()) contractsById.set(c.submission_id, [...(contractsById.get(c.submission_id) || []), c]);
  const byId = new Map<string, SheetDocument[]>();
  for (const doc of documentGroups.flat()) byId.set(doc.submission_id, [...(byId.get(doc.submission_id) || []), doc]);
  return {
    rows: eligible.map(s => buildSheetRow(s, byId.get(s.id) || [], directory, Date.now(), contractsById.get(s.id) || [])),
    refs: new Map(savedRefs.map(r => [r.submission_id, r.ref])),
  };
}
