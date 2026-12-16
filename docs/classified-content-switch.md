# Classified-listing criticism — temporary switch

Current state: **seller films and written comparisons restored** (owner requests, 16 December 2026). `SELLER_FILMS_ENABLED` controls the shared seller film, Sell mobile wrapper and VideoObject metadata independently. All six original page placements are retained: home, Sell, selling guide, broker guide, worth guide and transfer guide. Set it to `false` to hide the films again, then publish.

Restore written comparisons by setting `CLASSIFIED_CRITICISM_ENABLED` to `true` in `src/config/classifiedContent.ts`, then publish. Hide by setting it to `false`, then publish. These are site-wide release switches, not per-browser preferences or automatic schedules.

Original passages, film asset pointers, cover photos and JSX positions remain in their source files unchanged. Each switch restores its content in place. No automatic Monday date was chosen.

## Exact locations retained

- `src/components/SellerVsl.tsx`: entire seller film, its heading, summary and supporting links. All homepage, Sell, selling, broker, worth and transfer guide placements inherit `SELLER_FILMS_ENABLED`; buyer and Dallas films stay available.
- `src/pages/SellProperty.tsx`: corresponding VideoObject search metadata and mobile film wrapper.
- `src/components/SellerBrokerValue.tsx`: green ~43% broker/private-sale comparison and estimated sale-time bars; service and paperwork sections remain.
- `src/components/PlotResaleCalculator.tsx`: broker/private-sale comparison graphics, private-sale result and sale-time comparisons. Valuation input and broker result remain; original introduction is restored when enabled.
- `src/pages/GuideSellingCemeteryPlot.tsx`: “Broker or marketplace? Three things to weigh”; caution paragraphs under private sale; private-classified verification comparison.
- `src/pages/guide-selling-data.ts`: marketplace FAQ and private-sale timing FAQ, including their FAQ search metadata.
- `src/pages/GuidePreneedCemeteryPlots.tsx`: classified/auction caution paragraph and “classified listing from a stranger” passage.
- `src/pages/guide-preneed-data.ts`: by-owner risk myth.
- `src/pages/GuideCemeteryPlotCost.tsx`: classifieds/fraud comparison paragraph.
- `src/pages/CityPlotsPage.tsx`: classifieds/scams selling bullet on all metro pages.

- `src/pages/GuideBuyingCemeteryPlot.tsx`: broker/marketplace section, its navigation link and FAQ/schema, and the introductory comparison sentence.
- `src/components/seller-portal/WhyBrokerStrip.tsx`: rotating seller-portal comparison strip (full-service promise unaffected).

The annual report’s recorded research figures and neutral classified-market references are unchanged. General scam alerts and guidance are unchanged: these describe reported fraud, not blanket criticism of classified services.
