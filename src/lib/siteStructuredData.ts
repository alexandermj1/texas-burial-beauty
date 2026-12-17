// Sitewide structured data, sent in the <head> of every page by src/routes/__root.tsx.
// Claims kept narrow & verifiable.

// Sitewide LocalBusiness JSON-LD.
export const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": "https://texascemeterybrokers.com/#organization",
  "name": "Texas Cemetery Brokers",
  "alternateName": "TCB",
  "url": "https://texascemeterybrokers.com/",
  "logo": "https://texascemeterybrokers.com/favicon.png",
  "description": "Cemetery property brokerage serving Texas families, operating in partnership with Bayer Cemetery Brokers (CEB 1512, licensed in California). Helping buyers and sellers transact cemetery plots, niches, mausoleums and crypts across Dallas, Houston, Austin, San Antonio, Fort Worth and El Paso.",
  "telephone": "+1-214-230-4740",
  "email": "info@texascemeterybrokers.com",
  "priceRange": "$$",
  "areaServed": [
    {
      "@type": "State",
      "name": "Texas"
    },
    {
      "@type": "City",
      "name": "Dallas"
    },
    {
      "@type": "City",
      "name": "Fort Worth"
    },
    {
      "@type": "City",
      "name": "Houston"
    },
    {
      "@type": "City",
      "name": "Austin"
    },
    {
      "@type": "City",
      "name": "San Antonio"
    },
    {
      "@type": "City",
      "name": "El Paso"
    }
  ],
  "address": {
    "@type": "PostalAddress",
    "addressRegion": "TX",
    "addressCountry": "US"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 32.7831,
    "longitude": -96.8067
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday"
      ],
      "opens": "09:00",
      "closes": "18:00"
    }
  ],
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "telephone": "+1-214-230-4740",
      "email": "info@texascemeterybrokers.com",
      "contactType": "customer service",
      "areaServed": "US-TX",
      "availableLanguage": [
        "English"
      ]
    }
  ],
  "sameAs": [
    "https://www.bayercemeterybrokers.com/"
  ]
};

// WebSite JSON-LD enables sitelinks search box in Google.
export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://texascemeterybrokers.com/#website",
  "url": "https://texascemeterybrokers.com/",
  "name": "Texas Cemetery Brokers",
  "publisher": {
    "@id": "https://texascemeterybrokers.com/#organization"
  },
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://texascemeterybrokers.com/cemeteries?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
};

// Preferred sitelinks: the pages we want Google to surface under the homepage result, with clear, distinct names.
export const SITE_NAVIGATION_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SiteNavigationElement",
      "position": 1,
      "name": "Sell a Cemetery Plot",
      "description": "Free valuation and no upfront fees for Texas plot owners.",
      "url": "https://texascemeterybrokers.com/sell"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 2,
      "name": "Buy a Cemetery Plot",
      "description": "Below-market plots, niches and crypts across Texas.",
      "url": "https://texascemeterybrokers.com/buy"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 3,
      "name": "Texas Cemetery Directory",
      "description": "Find any cemetery in Texas and its plot pricing guidance.",
      "url": "https://texascemeterybrokers.com/cemeteries"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 4,
      "name": "Cemetery Plot Cost in Texas",
      "description": "What plots, niches and crypts cost by city in 2026.",
      "url": "https://texascemeterybrokers.com/cemetery-plot-cost-texas"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 5,
      "name": "Cemetery Property Types",
      "description": "Plots, companion spaces, lawn crypts, niches and mausoleums compared.",
      "url": "https://texascemeterybrokers.com/property-types"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 6,
      "name": "Guides",
      "description": "How to buy, sell and transfer cemetery property in Texas.",
      "url": "https://texascemeterybrokers.com/guides"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 7,
      "name": "Contact Us",
      "description": "Speak with a Texas cemetery broker — (214) 230-4740.",
      "url": "https://texascemeterybrokers.com/contact"
    }
  ]
};

