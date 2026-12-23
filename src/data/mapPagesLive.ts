// Kept apart from cemeteryMaps.ts so the footer does not load the map data.
/**
 * Whether the public map pages (/cemetery-maps and each cemetery's page) are open.
 * Off: both answer "page not found", and the footer link is hidden. The pages, drawings
 * and PDFs all stay in place — the PDFs, the phone app and email map links are unaffected.
 * To put the pages back: set this to true, and restore their sitemap.xml and llms.txt entries.
 */
export const MAP_PAGES_LIVE: boolean = false;
