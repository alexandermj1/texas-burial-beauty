# Seller valuation form order test v1

The chapter-style seller form (sell page, flagship and dossier cemetery pages; not the compact form on the contact and standard cemetery pages) draws A, B, C or D once per browser in equal quarters (src/components/seller/formTest.ts); ?sellform=A, B, C or D previews without counting. Only the live sites are counted. Every version saves the same record fields.

A (original): name, email and phone, cemetery, property kind with section, ownership, deed upload. Six screens.
B (property first): property kind, cemetery, section and spaces, ownership, name, email and phone, then the deed upload headed "Last step". Seven short screens.
C (short): property kind, cemetery with section, ownership, then a "Final step" screen with name, email, phone and the deed upload, which says the deed can follow by email. Four screens.
D (3D): the same four screens as C, but the first is the buyer form's 3D property chooser (burial plot first) in place of the picture cards; the number of spaces carries over, and the depth or arrangement picked is added above the seller's note. C against D isolates the 3D chooser.

Order, grouping and wording change together, so a winner is a version, not one of those alone.

Readout (project.seller_form_test; stages shown, started, screen, saved; saved carries deed true/false), one row per visit, weekly windows summed before dividing:

SELECT version, count() shown, sum(started) started, sum(saved) saved, sum(saved_deed) saved_with_deed FROM (SELECT session_id, any(JSONExtractString(properties_json,'version')) version, max(JSONExtractString(properties_json,'stage')='started') started, max(JSONExtractString(properties_json,'stage')='saved') saved, max(JSONExtractString(properties_json,'stage')='saved' AND JSONExtractBool(properties_json,'deed')) saved_deed FROM custom_events WHERE is_bot=false AND event_name='project.seller_form_test' GROUP BY session_id HAVING uniqExact(JSONExtractString(properties_json,'version'))=1 AND max(JSONExtractString(properties_json,'stage')='shown')) v GROUP BY version ORDER BY version

Where sellers stop, per version: count visits by the last `screen` value reached among visits that did not save.

Primary: saved requests per visit shown the form. Secondary: share of saved requests with a deed attached (C makes the deed easier to leave for later, so a higher completion rate with fewer deeds is a trade, not a clean win) and visits started per visit shown. "shown" counts every visit to a page carrying the form, including visitors who never scroll to it, so the rates are low by nature; compare versions with each other, not with other forms. Do not name a winner on a few dozen saved requests.
