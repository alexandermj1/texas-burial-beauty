# Sell page headline test, run 2 (from 1 Jan 2027)

The sell page's main headline draws A, B, D, E or F once per browser in equal fifths (every browser was redrawn for run 2) (src/components/seller/headlineTest.ts); ?headline=A, B, D, E or F previews without counting. Only the live sites are counted. Search engines and the server always get A. Only the two headline lines change; the paragraph, button and everything below are the same. The draw is independent of the form-order test, so each headline is seen with every form version in equal shares.

A (original): Sell your plot / the right way.
B (valuation): What is your / plot worth?
D (done for you): Sell your plot. / We do the rest.
E (act now): Sell with us / today.
F (best price): Get the most / for your plot.
C (Sell your plot / the safe way.) was retired by the owner on 1 Jan 2027; its letter is not reused. Run 1 events carry no run property.

Readout (project.seller_headline_test; stages shown, saved), one row per visit, weekly windows summed before dividing:

SELECT version, count() shown, sum(saved) saved FROM (SELECT session_id, any(JSONExtractString(properties_json,'version')) version, max(JSONExtractString(properties_json,'stage')='saved') saved FROM custom_events WHERE is_bot=false AND event_name='project.seller_headline_test' AND JSONExtractInt(properties_json,'run')=2 GROUP BY session_id HAVING uniqExact(JSONExtractString(properties_json,'version'))=1 AND max(JSONExtractString(properties_json,'stage')='shown')) v GROUP BY version ORDER BY version

Primary: saved valuation requests per visit shown the headline. "saved" counts a request sent from the sell page in the same page visit. Do not name a winner on a few dozen saved requests; with five wordings and four form versions, expect this to need several hundred sell-page visits per wording.
