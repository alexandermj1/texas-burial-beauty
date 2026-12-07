import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import Seo from "@/components/Seo";
import TexasCemeteryPlotStatistics from "@/pages/TexasCemeteryPlotStatistics";

const ldBlocks = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("structured data in build-time HTML", () => {
  it("writes a page's JSON-LD into the rendered page, not only after scripts run", () => {
    const html = renderToStaticMarkup(<Seo title="t" description="d" jsonLd={{ "@type": "Article", headline: "a </script> b" }} />);
    expect(ldBlocks(html)).toEqual([{ "@type": "Article", headline: "a </script> b" }]);
  });

  it("gives the annual report its Article, Dataset, breadcrumb and question data without JavaScript", () => {
    const html = renderToStaticMarkup(<StaticRouter location="/texas-cemetery-plot-statistics"><TexasCemeteryPlotStatistics /></StaticRouter>);
    expect(ldBlocks(html).map((b) => b["@type"])).toEqual(["Article", "Dataset", "BreadcrumbList", "FAQPage"]);
  });
});
