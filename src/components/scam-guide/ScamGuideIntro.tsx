import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import "@/styles/scam-guide.css";
import { DALLAS_WEEK, EXAMPLES, IN_COMMON, KEY_POINTS, SCAM_GUIDE_UPDATED, TCE_PAGE } from "@/data/scamGuide";
import textShot from "@/assets/scam-guide/scam-example-text.png.asset.json";
import checkShot from "@/assets/scam-guide/scam-example-check.png.asset.json";
import emailShot from "@/assets/scam-guide/scam-example-email.png.asset.json";

const SHOTS = { text: textShot.url, check: checkShot.url, email: emailShot.url };
const JUMPS = [["the scams", "patterns"], ["fees", "fees"], ["questions to ask", "checklist"], ["if you have paid", "help"]];

/**
 * The opening of the scam guide: title, three key points and the real examples.
 * `brief` is the homepage summary, which stops after the three pictures.
 */
const ScamGuideIntro = ({ titleAs: Title = "h1", brief = false, onOpen }: { titleAs?: "h1" | "h2"; brief?: boolean; onOpen?: () => void }) => {
  const Sub = Title === "h1" ? "h2" : "h3";
  return (
    <>
      <section className="sg-hero">
        <div>
          <div className="sg-tags"><span>Consumer warning</span><span>Updated {SCAM_GUIDE_UPDATED}</span></div>
          <Title id="scam-guide-title" className="sg-title">
            {onOpen ? <Button variant="ghost" onClick={onOpen} aria-expanded={false} aria-controls="scam-guide-full" className="block h-auto w-full whitespace-normal rounded-none p-0 text-center text-inherit [font:inherit] [text-wrap:balance] hover:bg-transparent">Texas Online Cemetery Property Scam Warning</Button> : "Texas Online Cemetery Property Scam Warning"}
          </Title>
          <span className="sg-hero-rule" />
          <p className="sg-lede">Recurring listing charges can add up, and fake buyers can put your money at risk when you sell a burial plot. This guide explains the warning signs and what to ask before you pay. The scams described below are ones our customers and partners have notified us of.</p>
          {onOpen && <Button variant="outline" onClick={onOpen} aria-expanded={false} aria-controls="scam-guide-full" className="sg-btn sg-btn-lg mt-5 h-auto whitespace-normal">Read full alert <ChevronDown aria-hidden /></Button>}
          <div className="sg-hero-foot">
            <span>Free to reprint with credit</span>
            <span className="sg-noprint">Jump to: {JUMPS.map(([label, hash], i) => (
              <span key={hash}>{i > 0 && ", "}<Link to={{ hash: `#${hash}` }}>{label}</Link></span>
            ))}</span>
          </div>
        </div>
      </section>

      <section className="sg-white" style={{ borderTop: 0 }}>
        <div className="sg-wrap sg-keys">
          {KEY_POINTS.map(([title, text]) => (
            <div key={title}><Sub>{title}</Sub><p className="sg-soft">{text}</p></div>
          ))}
        </div>
      </section>

      <section className="sg-wrap sg-sec">
        <div className="sg-head">
          <span className="sg-tag">Reported in 2026</span>
          <Sub className="sg-h2">What plot sellers are being sent right now</Sub>
          <p className="sg-soft">The Cemetery Exchange, a national listing service, keeps a public list of scam attempts reported by plot sellers. Its latest dated entry is September 28, 2026. The three examples below come from that list, and one of the reports is from a seller in Dallas.</p>
        </div>
        <div className="sg-figs">
          {EXAMPLES.map((item) => (
            <figure key={item.key}>
              <div className="sg-shot"><img src={SHOTS[item.key]} alt={item.alt} width={item.width} height={item.height} loading="lazy" /></div>
              <figcaption><h3>{item.title}</h3><p className="sg-sm sg-soft">{item.note}</p></figcaption>
            </figure>
          ))}
        </div>
        {!brief && (
          <>
            <div className="sg-grid">
              <div className="sg-stack">
                <h3 className="sg-h3">One Dallas seller’s week, April 2026</h3>
                <ol className="sg-rows sg-dated">{DALLAS_WEEK.map(([day, text]) => <li key={day}><span>{day}</span><span>{text}</span></li>)}</ol>
              </div>
              <div className="sg-stack">
                <h3 className="sg-h3">What the 2026 reports have in common</h3>
                <ul className="sg-rows">{IN_COMMON.map((text) => <li key={text}>{text}</li>)}</ul>
              </div>
            </div>
            <p className="sg-note">Many of the messages open with the same words, “highly and urgently interested in your Cemetery plot”. It is a form letter sent to many sellers at once. The Cemetery Exchange advises sellers not to reply to texts from strangers: a real buyer will phone, usually from a number near the cemetery.</p>
          </>
        )}
        <p className="sg-xs sg-soft">Source for this section: The Cemetery Exchange, “Current Scam Alerts” ({TCE_PAGE}), latest dated entry September 28, 2026, viewed December 1, 2026. Seller reports are summarised. Names, phone numbers and account details have been left out.</p>
      </section>
    </>
  );
};

export default ScamGuideIntro;
