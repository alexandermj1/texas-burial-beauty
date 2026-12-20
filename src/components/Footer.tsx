import { Phone, Mail, Shield, Sparkles } from "lucide-react";
import { Link } from "@/lib/router-compat";

const Footer = () => {
  return (
    <footer className="py-12 border-t border-border bg-card">
      <div className="container mx-auto px-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          <div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-display text-lg text-foreground">Texas Cemetery</span>
              <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Brokers</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Cemetery brokerage serving Texas families in partnership with Bayer Cemetery Brokers — a licensed California brokerage (CEB 1512) drawing on 30+ years of resale experience.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm text-foreground mb-3">Contact</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <a href="tel:+12142304740" className="flex items-center gap-2 hover:text-foreground transition-colors">
                <Phone className="w-3.5 h-3.5" /> (214) 230-4740
              </a>
              <a href="mailto:info@texascemeterybrokers.com" className="flex items-center gap-2 hover:text-foreground transition-colors">
                <Mail className="w-3.5 h-3.5" /> info@texascemeterybrokers.com
              </a>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm text-foreground mb-3">Quick Links</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <Link to="/cemeteries" className="block hover:text-foreground transition-colors">Cemeteries</Link>
              <Link to="/cemetery-maps" className="block hover:text-foreground transition-colors">Cemetery Section Maps</Link>
              <Link to="/buy" className="block hover:text-foreground transition-colors">Buy Property</Link>
              <Link to="/sell" className="block hover:text-foreground transition-colors">Sell Property</Link>
              <Link to="/property-types" className="block hover:text-foreground transition-colors">Property Types</Link>
              <Link to="/what-is-my-cemetery-plot-worth-texas" className="block hover:text-foreground transition-colors">What Is My Plot Worth?</Link>

              <Link to="/partners" className="block hover:text-foreground transition-colors">Our Partners</Link>
              <Link to="/the-cemetery-exchange" className="block hover:text-foreground transition-colors">Recommended Listing Service</Link>
              <Link to="/contact" className="block hover:text-foreground transition-colors">Contact</Link>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm text-foreground mb-3">Plots by City</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <Link to="/cemetery-plots-for-sale-dallas" className="block hover:text-foreground transition-colors">Dallas–Fort Worth</Link>
              <Link to="/cemetery-plots-for-sale-houston" className="block hover:text-foreground transition-colors">Houston</Link>
              <Link to="/cemetery-plots-for-sale-austin" className="block hover:text-foreground transition-colors">Austin</Link>
              <Link to="/cemetery-plots-for-sale-san-antonio" className="block hover:text-foreground transition-colors">San Antonio</Link>
              <Link to="/cemetery-plots-for-sale-texas" className="block hover:text-foreground transition-colors">All of Texas</Link>
              <Link to="/cemetery-plot-cost-texas" className="block hover:text-foreground transition-colors">Plot cost guide</Link>
              <Link to="/texas-cemetery-plot-statistics" className="block hover:text-foreground transition-colors">2026 Annual Report</Link>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm text-foreground mb-3">Service Areas</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Dallas · Fort Worth · Houston · Austin · San Antonio · El Paso · Statewide Texas
            </p>
          </div>

        </div>
        <div className="divider-earth mb-6" />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Texas Cemetery Brokers. All rights reserved. In partnership with Bayer Cemetery Brokers. ·{" "}
            <Link to="/privacy" className="hover:text-foreground transition-colors underline underline-offset-2">Privacy Policy</Link>
          </p>

          <div className="flex items-center gap-4">
            <Link
              to="/seller-portal"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/40 hover:text-primary transition-colors"
            >
              <Sparkles className="w-3 h-3" /> Seller Portal (Beta)
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/40 hover:text-muted-foreground transition-colors"
            >
              <Shield className="w-3 h-3" /> Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
