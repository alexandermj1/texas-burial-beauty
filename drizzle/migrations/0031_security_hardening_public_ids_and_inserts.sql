-- 1) Opaque public listing references ---------------------------------------
CREATE OR REPLACE FUNCTION public.opaque_listing_ref(_id uuid)
RETURNS uuid LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT md5(_id::text || ':tcb-public-listing-ref')::uuid $$;

ALTER FUNCTION public.get_public_featured_plots() RENAME TO featured_plot_rows_internal;
REVOKE ALL ON FUNCTION public.featured_plot_rows_internal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.featured_plot_rows_internal() TO service_role;

CREATE FUNCTION public.get_public_featured_plots()
RETURNS TABLE(id uuid, cemetery text, city text, plot_type text, section text, spaces integer, created_at timestamp with time zone)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.opaque_listing_ref(f.id), f.cemetery, f.city, f.plot_type, f.section, f.spaces, f.created_at
  FROM public.featured_plot_rows_internal() f
  ORDER BY f.created_at DESC, f.id;
$$;
GRANT EXECUTE ON FUNCTION public.get_public_featured_plots() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_public_featured_plot_ranges()
 RETURNS TABLE(id uuid, cemetery text, city text, plot_type text, section text, spaces integer, created_at timestamp with time zone, retail_low numeric, retail_high numeric, resale_low numeric, resale_high numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 WITH priced AS (
 SELECT f.*, s.cemetery_retail AS retail,
 CASE WHEN s.accepted_quote_amount > 0 THEN s.accepted_quote_amount WHEN s.quote_amount > 0 THEN s.quote_amount END AS net,
 greatest(coalesce(s.transfer_fee_amount,0),0) AS transfer,
 coalesce((SELECT sum(greatest((fee->>'amount')::numeric,0)) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(s.buyer_fees)='array' THEN s.buyer_fees ELSE '[]'::jsonb END) fee WHERE fee->>'amount' ~ '^[0-9]+(\.[0-9]+)?$'),0) AS extra
 FROM public.featured_plot_rows_internal() f JOIN public.contact_submissions s ON s.id=f.id
 ), totals AS (
 SELECT priced.*, net+transfer+round((net+transfer)*0.15)+extra AS buyer FROM priced
 )
 SELECT public.opaque_listing_ref(id), cemetery, city, plot_type, section, spaces, created_at,
 CASE WHEN retail>0 AND buyer>0 AND buyer<retail THEN floor(retail/2500)*2500 END,
 CASE WHEN retail>0 AND buyer>0 AND buyer<retail THEN (floor(retail/2500)+1)*2500 END,
 CASE WHEN retail>0 AND buyer>0 AND buyer<retail THEN floor(buyer/2500)*2500 END,
 CASE WHEN retail>0 AND buyer>0 AND buyer<retail THEN (floor(buyer/2500)+1)*2500 END
 FROM totals ORDER BY created_at DESC, id;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_shopfront_plots()
 RETURNS TABLE(id uuid, cemetery text, city text, section text, spaces integer, savings_percent integer, is_featured boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 WITH eligible AS (
 SELECT s.*, s.listing_tier IN ('featured','custom_plus','set_your_price','set_your_own_price') AS featured
 FROM public.contact_submissions s
 WHERE s.deleted_at IS NULL AND s.archived_at IS NULL AND s.sold_at IS NULL AND s.listing_paid_at IS NOT NULL AND nullif(trim(s.cemetery),'') IS NOT NULL
 AND (s.listing_tier IN ('featured','custom_plus','set_your_price','set_your_own_price') OR (s.listing_tier IN ('starter','pro') AND s.la_signed_at IS NOT NULL))
 ), ranked AS (
 SELECT e.*, row_number() OVER (PARTITION BY featured ORDER BY listing_paid_at DESC,id) AS placement FROM eligible e
 ), priced AS (
 SELECT r.*, CASE WHEN accepted_quote_amount>0 THEN accepted_quote_amount WHEN quote_amount>0 THEN quote_amount END AS net,
 greatest(coalesce(transfer_fee_amount,0),0) AS transfer,
 coalesce((SELECT sum(greatest((fee->>'amount')::numeric,0)) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(buyer_fees)='array' THEN buyer_fees ELSE '[]'::jsonb END) fee WHERE fee->>'amount' ~ '^[0-9]+(\.[0-9]+)?$'),0) AS extra
 FROM ranked r WHERE featured OR placement<=50
 ), totals AS (
 SELECT p.*, net+transfer+round((net+transfer)*0.15)+extra AS buyer FROM priced p
 )
 SELECT public.opaque_listing_ref(t.id), coalesce(nullif(c.name,''),t.cemetery), coalesce(nullif(t.cemetery_city,''),c.city,''),
 coalesce(nullif(public.shopfront_lawn_label(t.section),''),nullif(public.shopfront_lawn_label(t.lawn),''),''),
 greatest(coalesce(t.plot_count,CASE WHEN trim(t.spaces) ~ '^[0-9]{1,3}$' THEN trim(t.spaces)::integer END,0),0),
 CASE WHEN t.cemetery_retail>0 AND t.buyer>0 AND t.buyer<t.cemetery_retail AND floor((1-t.buyer/t.cemetery_retail)*10)*10>=10
 THEN (floor((1-t.buyer/t.cemetery_retail)*10)*10)::integer END,
 t.featured
 FROM totals t LEFT JOIN LATERAL (
 SELECT tc.name,tc.city FROM public.texas_cemeteries tc WHERE tc.deleted_at IS NULL AND (lower(tc.name)=lower(t.cemetery) OR lower(tc.canonical_name)=lower(t.cemetery))
 ORDER BY (lower(tc.name)=lower(t.cemetery)) DESC,tc.id LIMIT 1
 ) c ON true ORDER BY t.featured DESC,t.listing_paid_at DESC,t.id;
$function$;

-- 2) A signed-in person may only check their own role -------------------------
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  ) AND (
    coalesce(auth.role(), '') IN ('', 'service_role')
    OR auth.uid() = _user_id
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  )
$function$;

-- 3) Public form inserts keep only ordinary form fields -----------------------
CREATE OR REPLACE FUNCTION public.sanitize_public_submission()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  v_role text := coalesce(auth.role(), '');
BEGIN
  -- The system (no web caller), the service role and team members keep full control.
  IF v_role IN ('', 'service_role') THEN RETURN NEW; END IF;
  IF v_role = 'authenticated' AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin','staff','agent')
  ) THEN RETURN NEW; END IF;

  -- Money, listing and sale state
  NEW.quote_amount := NULL; NEW.transfer_fee_amount := NULL; NEW.quote_message := NULL; NEW.quote_sent_at := NULL;
  NEW.quote_response := NULL; NEW.quote_responded_at := NULL; NEW.quote_template := NULL; NEW.quote_net_amount := NULL;
  NEW.quote_expires_at := NULL; NEW.quote_approved_by := NULL; NEW.accepted_quote_amount := NULL; NEW.list_price := NULL;
  NEW.cemetery_retail := NULL; NEW.buyer_fees := '[]'::jsonb; NEW.acceptance_channel := NULL;
  NEW.listing_tier := NULL; NEW.listing_paid_at := NULL; NEW.listing_live_at := NULL; NEW.listing_url := NULL;
  NEW.listing_number := NULL; NEW.listing_option := NULL;
  NEW.payment_link_sent_at := NULL; NEW.payment_received_at := NULL; NEW.receipt_sent_at := NULL;
  NEW.sold_at := NULL; NEW.sold_price := NULL; NEW.seller_payout_status := NULL; NEW.seller_payout_paid_at := NULL;
  NEW.reserved_at := NULL; NEW.reserved_until := NULL; NEW.reserved_by_email := NULL; NEW.reserved_by_name := NULL;
  NEW.reserved_by_submission_id := NULL;
  -- Paperwork and signatures
  NEW.la_issued_at := NULL; NEW.la_signature_expires_at := NULL; NEW.la_signed_at := NULL; NEW.la_countersigned_at := NULL;
  NEW.contracts_completed_at := NULL; NEW.poa_signed_at := NULL; NEW.poa_notarized_at := NULL; NEW.bluenotary_session_url := NULL;
  NEW.documents_requested_at := NULL; NEW.documents_completed_at := NULL;
  NEW.docusign_status := 'not_sent'; NEW.docusign_sent_at := NULL; NEW.docusign_signed_at := NULL; NEW.docusign_envelope_url := NULL;
  NEW.multi_owner_perm_required := false; NEW.multi_owner_perm_signed_at := NULL;
  NEW.gov_id_on_file := false; NEW.deed_on_file := false; NEW.death_cert_on_file := false;
  NEW.authorization_confirmed := false; NEW.cemetery_verified_ownership := NULL;
  NEW.ownership_answers := '{}'::jsonb; NEW.ownership_roster := '[]'::jsonb; NEW.ownership_reviewed_at := NULL;
  NEW.plot_description := NULL;
  -- Staff and system state
  NEW.customer_profile_id := NULL; NEW.handled := false; NEW.handled_by_user_id := NULL; NEW.handled_by_name := NULL;
  NEW.handled_at := NULL; NEW.admin_notes := NULL; NEW.closed_at := NULL; NEW.closed_outcome := NULL;
  NEW.deleted_at := NULL; NEW.deleted_by := NULL; NEW.archived_at := NULL; NEW.archived_by := NULL; NEW.morgued_at := NULL;
  NEW.pipeline_stage_override := NULL; NEW.custom_tag := NULL; NEW.gdrive_url := NULL; NEW.source_email_id := NULL;
  NEW.reply_dismissed_at := NULL; NEW.manual_followup := false; NEW.needs_quote := false;
  NEW.document_followup_paused_at := NULL; NEW.document_followup_pause_reason := NULL;
  NEW.cemetery_merge_history := '[]'::jsonb; NEW.matched_seller_ids := '[]'::jsonb;
  NEW.ai_summary := NULL; NEW.ai_summary_at := NULL; NEW.ai_summary_key := NULL; NEW.ai_paused_at := NULL;
  NEW.ai_history_summary := NULL; NEW.ai_history_summary_through := NULL;
  NEW.ai_autopilot := false; NEW.buyer_ai_auto_reply_disabled := false;
  -- Attached files may only point at the public upload folder
  NEW.seller_attachments := coalesce((
    SELECT jsonb_agg(e)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.seller_attachments) = 'array' THEN NEW.seller_attachments ELSE '[]'::jsonb END) e
    WHERE e->>'path' LIKE 'public-intake/%' AND e->>'path' NOT LIKE '%..%'
  ), '[]'::jsonb);
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS aaa_sanitize_public_submission ON public.contact_submissions;
CREATE TRIGGER aaa_sanitize_public_submission
BEFORE INSERT ON public.contact_submissions
FOR EACH ROW EXECUTE FUNCTION public.sanitize_public_submission();