CREATE OR REPLACE FUNCTION public.get_public_buy_price_guide()
RETURNS TABLE(cemetery text, city text, listings integer, spaces integer, typical_low integer, typical_high integer, below_cemetery_percent integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 WITH eligible AS (
 SELECT coalesce(nullif(c.name,''), s.cemetery) AS cem, coalesce(nullif(c.city,''), nullif(s.cemetery_city,''), '') AS cty,
 CASE WHEN s.accepted_quote_amount>0 THEN s.accepted_quote_amount WHEN s.quote_amount>0 THEN s.quote_amount END AS net,
 greatest(coalesce(s.transfer_fee_amount,0),0) AS transfer,
 CASE WHEN s.cemetery_retail>0 THEN s.cemetery_retail END AS retail,
 greatest(coalesce(s.plot_count, CASE WHEN trim(s.spaces) ~ '^[0-9]{1,3}$' THEN trim(s.spaces)::integer END, 0), 0) AS n
 FROM public.contact_submissions s
 LEFT JOIN LATERAL (
 SELECT tc.name, tc.city FROM public.texas_cemeteries tc WHERE tc.deleted_at IS NULL AND (lower(tc.name)=lower(s.cemetery) OR lower(tc.canonical_name)=lower(s.cemetery))
 ORDER BY (lower(tc.name)=lower(s.cemetery)) DESC, tc.id LIMIT 1
 ) c ON true
 WHERE s.deleted_at IS NULL AND s.archived_at IS NULL AND s.sold_at IS NULL AND s.listing_paid_at IS NOT NULL AND nullif(trim(s.cemetery),'') IS NOT NULL
 AND (s.listing_tier IN ('featured','custom_plus','set_your_price','set_your_own_price') OR (s.listing_tier IN ('starter','pro') AND s.la_signed_at IS NOT NULL))
 AND (s.property_type ILIKE '%burial%' OR s.property_type ILIKE '%grave%') AND s.property_type NOT ILIKE '%crypt%'
 ), priced AS (
 -- Per-space buyer price on the new-offer basis: (seller price + transfer fee) x 1.15, never under 70% of cemetery retail.
 SELECT e.*, greatest((net+transfer)*1.15, coalesce(retail*0.70, 0)) AS ps FROM eligible e WHERE net>0
 ), agg AS (
 SELECT cem, max(cty) AS cty, count(*) AS listings, sum(n) AS spaces,
 percentile_cont(0.25) WITHIN GROUP (ORDER BY ps) AS lo,
 percentile_cont(0.5) WITHIN GROUP (ORDER BY ps) AS med,
 percentile_cont(0.75) WITHIN GROUP (ORDER BY ps) AS hi,
 percentile_cont(0.5) WITHIN GROUP (ORDER BY retail) FILTER (WHERE retail>0) AS retail_med
 FROM priced GROUP BY cem HAVING count(*)>=3
 )
 SELECT cem, cty, listings::integer, spaces::integer,
 (round(lo/250)*250)::integer, (round(hi/250)*250)::integer,
 CASE WHEN retail_med>0 AND med<retail_med AND floor((1-med/retail_med)*20)*5>=10 THEN (floor((1-med/retail_med)*20)*5)::integer END
 FROM agg ORDER BY listings DESC, cem;
$$;
REVOKE ALL ON FUNCTION public.get_public_buy_price_guide() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_buy_price_guide() TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.get_public_buy_price_guide() IS 'Buy-page price guide: per-cemetery typical buyer price per burial space from at least three paid unsold listings, rounded to $250. No listing, section, plot identifier, seller or cemetery counter price.';