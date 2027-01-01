# Sell page headline test v1

The sell page's main headline draws A, B, C or D once per browser in equal quarters (src/components/seller/headlineTest.ts); ?headline=A, B, C or D previews without counting. Only the live sites are counted. Search engines and the server always get A. Only the two headline lines change; the paragraph, button and everything below are the same. The draw is independent of the form-order test, so each headline is seen with every form version in equal shares.

A (original): Sell your plot / the right way.
B (valuation): What is your / plot worth?
C (safety): Sell your plot / the safe way.
D (done for you): Sell your plot. / We do the rest.

Readout (project.seller_headline_test; stages shown, saved), one row per visit, weekly windows summed before dividing:

SELECT version, count() shown, sum(saved) saved FROM (SELECT session_id, any(JSONExtractString(properties_json,'version')) version, max(JSONExtractString(properties_json,'stage')='saved') saved FROM custom_events WHERE is_bot=false AND event_name='project.seller_headline_test' GROUP BY session_id HAVING uniqExact(JSONExtractString(properties_json,'version'))=1 AND max(JSONExtractString(properties_json,'stage')='shown')) v GROUP BY version ORDER BY version

Primary: saved valuation requests per visit shown the headline. "saved" counts a request sent from the sell page in the same page visit. Do not name a winner on a few dozen saved requests; with four wordings and four form versions, expect this to need several hundred sell-page visits per wording.
