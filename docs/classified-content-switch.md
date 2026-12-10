# Classified-listing criticism — temporary switch

Current state: **off**. Restore by setting `CLASSIFIED_CRITICISM_ENABLED` to `true` in `src/config/classifiedContent.ts`, then publish. Hide by setting it to `false`, then publish. This is a site-wide release switch, not a per-browser preference or an automatic schedule.

Original passages, film asset pointers, cover photos and JSX positions remain in their source files unchanged. Restoring the switch restores them in place. No automatic Monday date was chosen.

## Exact locations retained

- `src/components/SellerVsl.tsx`: entire seller film, its heading, summary and supporting links. All homepage, Sell, selling, broker, worth and transfer guide placements inherit this switch; buyer and Dallas films stay available.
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
