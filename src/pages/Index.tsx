import FeaturedPlotShopfronts from "@/components/FeaturedPlotShopfronts";
import { homepageSections } from "@/config/homepageSections";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import SellerVsl from "@/components/SellerVsl";
import AboutSeoSection from "@/components/AboutSeoSection";
import { BuyerPromoAnimation, SellerPromoAnimation } from "@/components/PromoAnimation";
import PriceComparison from "@/components/PriceComparison";
import PreneedBlock from "@/components/PreneedBlock";

import ListingFeePromo from "@/components/ListingFeePromo";
import HowItWorksSection from "@/components/HowItWorksSection";
import WhyUsSection from "@/components/WhyUsSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import FAQSection from "@/components/FAQSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import StoryStrip from "@/components/StoryStrip";
import HomeCemeteryMap from "@/components/HomeCemeteryMap";
import FeaturedDallasCemeteries from "@/components/FeaturedDallasCemeteries";
import BuyerWizard from "@/components/BuyerWizard";
import MarketReportHomeSection from "@/components/MarketReportHomeSection";
import ReportContributorsStrip from "@/components/ReportContributorsStrip";
import PressFeature from "@/components/PressFeature";
import cemeteriesImg from "@/assets/story-cemeteries.png";
import propertyTypesImg from "@/assets/story-property-types.png";
import mobileImg from "@/assets/story-mobile.png";
import Seo from "@/components/Seo";
import { useIsMobile } from "@/hooks/use-mobile";
import { guides as guideEntries } from "@/pages/Guides";
import GuidesCarousel from "@/components/GuidesCarousel";
import { useLocation } from "@/lib/router-compat";
import { showScamGuideUnderMap } from "@/data/scamGuide";
import ScamGuideHomeSection from "@/components/ScamGuideHomeSection";
import CemeteryExchangeEndorsement from "@/components/CemeteryExchangeEndorsement";
import hibiscusFlower from "@/assets/flowers/hibiscus-red.png.asset.json";
import monsteraLeaf from "@/assets/flowers/monstera.png.asset.json";

const HOME_FAQ_JSONLD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How much can I save buying cemetery property in Texas through a broker?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Most buyers save 30–50% versus purchasing directly from a Texas cemetery because we source from private sellers and pass the savings on.",
      },
    },
    {
      "@type": "Question",
      name: "What areas of Texas do you serve?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "All of Texas, with focus on Dallas–Fort Worth, Greater Houston, Austin, San Antonio and El Paso.",
      },
    },
    {
      "@type": "Question",
      name: "Do you offer financing on cemetery property?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Families planning ahead (pre-need) can spread the cost over 24 months at 0% interest — no interest and no finance charges.",
      },
    },
    {
      "@type": "Question",
      name: "Are there upfront fees to sell my cemetery plot?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Our one-time upfront listing fees are Starter $299, Pro $399, Featured $499. Valuations are free; the seller’s 15% commission at closing is separate.",
      },
    },
    {
      "@type": "Question",
      name: "What is the buying or selling process for a Texas cemetery plot?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Every transaction is different. We handle all the coordination with the cemetery to keep things moving as smoothly as possible, and we keep you updated throughout the process.",
      },
    },
  ],
};

const Index = () => {
  const isMobile = useIsMobile();
  // Shared-link visitors see the alert under the map; everyone else sees it near the footer.
  const { search } = useLocation();
  const scamAlertVisit = showScamGuideUnderMap(search);

  return (
    <div className="min-h-screen bg-background flex flex-col [&>footer]:mt-auto">
      <Seo
        title="Texas Cemetery Brokers | Buy and Sell Cemetery Plots in TX"
        description="Texas Cemetery Brokers is a Texas cemetery plot broker, helping families buy and sell grave plots, mausoleum crypts and cremation niches across the state."
        path="/"
        jsonLd={HOME_FAQ_JSONLD}
      />
      <Navbar framed editorial />
      <HeroSection />
      <PressFeature />

      {isMobile && <SellerVsl ctaHref="/sell#quote-form" title="How selling with us works" />}
      {isMobile && <SellerPromoAnimation />}
      <HomeCemeteryMap />
      {scamAlertVisit && <ScamGuideHomeSection />}
      {!isMobile && <SellerVsl ctaHref="/sell#quote-form" title="How selling with us works" />}
      {homepageSections.featuredShopfronts && <FeaturedPlotShopfronts />}


      <MarketReportHomeSection />
      <GuidesCarousel />

      <AboutSeoSection />
      <BuyerPromoAnimation />
      <ReportContributorsStrip />

      <FeaturedDallasCemeteries variant="compact" />

      <section id="buyer-inquiry" aria-label="Find a cemetery property" className="scroll-mt-24 bg-background px-4 py-8 sm:px-8 sm:py-10">
        <div className="mx-auto w-full max-w-[1240px] border border-foreground/20 px-5 py-10 sm:px-8 sm:py-12 lg:px-10 [&>div>div:first-child]:border-t-0 [&>div>div:first-child]:pt-0">
          <BuyerWizard variant="embedded" alternateOpening source="homepage_buy_wizard" inquiryChannel="texas_home_buy_wizard" />
        </div>
      </section>

      <StoryStrip
        img={propertyTypesImg}
        eyebrow="Comparing"
        title="Understanding every type of resting place."
        body="Plots, niches, crypts and family estates — see the differences and decide what fits."
        to="/property-types"
        cta="Explore property types"
        side="right"
        variant="compact"
      />

      {!isMobile && <SellerPromoAnimation />}
      <ListingFeePromo />
      <PriceComparison />
      <PreneedBlock variant="home" eyebrow="Planning ahead · Pre-need" />
      <HowItWorksSection />


      <StoryStrip
        img={cemeteriesImg}
        eyebrow="Researching"
        title="Every cemetery in Texas, one trusted partner."
        body="From Dallas to Houston, search the cemeteries that matter to your family."
        to="/cemeteries"
        cta="Browse cemeteries"
        side="left"
        variant="wide"
      />


      <WhyUsSection />
      <TestimonialsSection />
      <CemeteryExchangeEndorsement />

      <StoryStrip
        img={mobileImg}
        eyebrow="On the go"
        title="Cemetery property, in the palm of your hand."
        body="Start your search or list a plot from anywhere — designed to work beautifully on every device."
        to="/buy"
        cta="Get a personal match"
        side="right"
        variant="overlay"
      />

      <FAQSection />
      <ContactSection />
      {!scamAlertVisit && <ScamGuideHomeSection />}
      <Footer />
    </div>
  );
};

export default Index;
