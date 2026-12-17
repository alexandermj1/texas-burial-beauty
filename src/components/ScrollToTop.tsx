import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";

// A link to a named section (for example /#scam-guide) must land on that
// section. The page keeps growing as pictures and films load, so the jump is
// repeated briefly until the layout has settled.
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const id = decodeURIComponent(hash.slice(1));
    let cancelled = false;
    const stop = () => { cancelled = true; };
    const jump = () => { if (!cancelled) document.getElementById(id)?.scrollIntoView(); };
    const timers = [0, 300, 900, 1800, 3000].map((ms) => window.setTimeout(jump, ms));
    window.addEventListener("wheel", stop, { passive: true, once: true });
    window.addEventListener("touchmove", stop, { passive: true, once: true });
    window.addEventListener("keydown", stop, { once: true });
    return () => {
      stop();
      timers.forEach(window.clearTimeout);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;
