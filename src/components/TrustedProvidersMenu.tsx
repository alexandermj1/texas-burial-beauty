import { useId, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowUpRight, ChevronDown, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CEMETERY_EXCHANGE_PATH } from "@/data/cemeteryExchangeRecommendation";
import cemeteryExchangeLogo from "@/assets/cemetery-exchange/round-logo-hq.png.asset.json";
import bayerLogo from "@/assets/bayer-logo-navy.png.asset.json";

export default function TrustedProvidersMenu({ mobile, className, onNavigate, onOpen }: {
  mobile: boolean;
  className: string;
  onNavigate: () => void;
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const show = () => { setOpen(true); onOpen(); };
  const navigate = () => { setOpen(false); onNavigate(); };
  const itemClass = "group flex items-start justify-between gap-3 rounded-md px-4 py-2 text-foreground transition-colors hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className={`relative ${mobile ? "w-full" : ""}`} onMouseEnter={() => { if (!mobile) show(); }} onMouseLeave={() => { if (!mobile) setOpen(false); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); event.stopPropagation(); } }}>
      <div className={`flex items-center ${className}`}>
        <Link to={CEMETERY_EXCHANGE_PATH} onClick={navigate} className="flex flex-1 items-center gap-2 py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
          {mobile && <ShieldCheck className="h-5 w-5" />}Trusted
        </Link>
        <Button variant="ghost" size="icon" aria-label="Show trusted providers" aria-expanded={open} aria-controls={id}
          onClick={() => { if (open) setOpen(false); else show(); }}
          className="h-7 w-7 shrink-0 text-inherit hover:bg-primary/10 hover:text-inherit">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {open && (
        <div id={id} aria-label="Trusted providers" className={mobile ? "pt-2" : "absolute right-0 top-full z-[60] w-80 max-w-[calc(100vw-2rem)] pt-2"}>
          <div className="rounded-md border border-primary/25 bg-popover p-2 text-popover-foreground shadow-lg">
            <p className="px-4 pb-2 pt-2 text-xs font-semibold text-foreground/70">Trusted providers</p>
            <Link to={CEMETERY_EXCHANGE_PATH} onClick={navigate} className={itemClass}>
              <img src={cemeteryExchangeLogo.url} alt="" className="h-10 w-10 shrink-0 object-contain" />
              <span><span className="block text-sm font-semibold">The Cemetery Exchange</span><span className="mt-1 block text-xs leading-5 text-foreground/80">For families who prefer a classified listing service.</span></span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-primary" />
            </Link>
            <a href="https://bayercemeterybrokers.com/" target="_blank" rel="noopener noreferrer" onClick={navigate} className={itemClass}>
              <img src={bayerLogo.url} alt="" className="h-10 w-10 shrink-0 object-contain" />
              <span><span className="block text-sm font-semibold">Bayer Cemetery Brokers</span><span className="mt-1 block text-xs leading-5 text-foreground/80">Our partner brokerage · Established 1996</span></span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-primary" />
            </a>
            <div className="mx-4 my-1 border-t border-border" />
            <Link to="/partners" onClick={navigate} className={itemClass}>
              <img src={bayerLogo.url} alt="" className="h-10 w-10 shrink-0 object-contain" />
              <span><span className="block text-sm font-semibold">Our partnership</span><span className="mt-1 block text-xs leading-5 text-foreground/80">Meet Bayer and our industry partners.</span></span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-primary" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}