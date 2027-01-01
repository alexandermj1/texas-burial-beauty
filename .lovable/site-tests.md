# Wording and layout tests started 1 Jan 2027

All draw once per browser in equal thirds through src/lib/splitTest.ts, independently of each other and of the older tests. Only the live sites are counted; a preview parameter shows a version without counting. The server and search engines always get A. None changes a saved record, except that the buyer contact test adds one "Preferred contact" line when a buyer asks for a text or a call. The homepage buy form is excluded and keeps the originals.

| Test | Preview | A (original) | B | C | Event |
|---|---|---|---|---|---|
| Progress wording, sell (chapter form) and buy forms | ?progress= | 01 of 06 | Step 1 of 6 · about a minute (2 minutes on the sell form), then Last step | 5 quick steps left, then Last step | project.form_progress_test (form, stage started/saved) |
| Buyer last screen: contact | ?contact= | Email and optional phone side by side | How should we reach you? Email / Text / Call; phone shown and required only for Text or Call | Email, with a "Text me the options too" tick-box that reveals the phone field | project.buyer_contact_test (stage shown/saved, reach) |
| Buyer last screen: headline and button | ?laststep= | We'll email you the best options within 20 minutes / Get options | Last step: where should we send your options for {cemetery}? / Email me my options | Get prices and plot options for {cemetery} / Send me my options, with "No obligation. We never share your details." | project.buyer_last_step_test (stage shown/saved) |
| Sell page on phones: where the form starts | ?phonelayout= | Form after the press logos, film and steps | Form directly under the headline, the rest below | Original plus a pinned bar: Free valuation · Call | project.sell_page_test, test=phone_layout (phones only) |
| Sell page: listing fees | ?fees= | Full packages on the page | Same, plus "Your valuation is free. You only choose a listing package if you decide to list." above the form | Packages replaced by one line "Listing from $299" | project.sell_page_test, test=fees |
| Standard cemetery page buttons | ?buttons= | Buy a plot here / Sell my plot here | Get prices here / What's my plot worth? | Get plot options here / Get my free valuation | project.cemetery_buttons_test (stage shown/clicked, side) |

Email is required in every buyer contact layout, because replies go by email. Cemetery button wordings never say what is or is not available (owner rule).

Readout, one row per visit (swap the event name, and add AND JSONExtractString(properties_json,'test')='fees' or 'phone_layout', or 'form'='buyer', where the event carries one):

SELECT version, count() visits, sum(done) done FROM (SELECT session_id, any(JSONExtractString(properties_json,'version')) version, max(JSONExtractString(properties_json,'stage') IN ('saved','clicked')) done FROM custom_events WHERE is_bot=false AND event_name='project.buyer_last_step_test' GROUP BY session_id HAVING uniqExact(JSONExtractString(properties_json,'version'))=1) v GROUP BY version ORDER BY version

Primary measures: progress, saved per started; buyer tests, saved per shown; phone layout, started and saved per shown; fees, saved per shown (packages bought per lead has to come from the records, not from these events); cemetery buttons, clicked per shown. With this many tests running at once each needs several hundred visits per version; do not name a winner on a few dozen.
