import video from "@/assets/sell/tcb-seller-vsl-v5.mp4.asset.json";
import cover from "@/assets/buy/buyer-film-cover-tudor-lawn.png.asset.json";

const SITE = "https://texascemeterybrokers.com";

export const sellerFilm = {
  video: video.url,
  cover: cover.url,
  title: "How Texas Cemetery Brokers sells your cemetery property",
  summary: "An overview of our mortuary and cemetery coordination, advance paperwork, buyer inquiries and closing support for Texas cemetery property sellers.",
};

export const sellerFilmJsonLd = (path: string): Record<string, unknown> => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "@id": `${SITE}/sell#seller-video`,
  name: sellerFilm.title,
  description: sellerFilm.summary,
  thumbnailUrl: `${SITE}${sellerFilm.cover}`,
  contentUrl: `${SITE}${sellerFilm.video}`,
  uploadDate: "2026-11-10T20:36:00Z",
  duration: "PT2M39S",
  inLanguage: "en-US",
  isFamilyFriendly: true,
  publisher: { "@id": `${SITE}/#organization` },
  isPartOf: { "@type": "WebPage", "@id": `${SITE}${path}` },
});
