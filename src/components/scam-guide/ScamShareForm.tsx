import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SHARE_ROLES, prepareScamReport, type ShareRole } from "@/data/scamGuide";

/** "Tell us what happened to you": saves a visitor's account for staff to read. */
const ScamShareForm = () => {
  const [role, setRole] = useState<ShareRole>("selling");
  const [company, setCompany] = useState("");
  const [story, setStory] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const report = prepareScamReport({ role, company, story, email, consent });
    if (!report) { setState("failed"); return; }
    setState("sending");
    const { error } = await supabase.from("scam_experience_reports").insert(report);
    setState(error ? "failed" : "sent");
  };
  const reset = () => { setState("idle"); setCompany(""); setStory(""); setEmail(""); };

  if (state === "sent") {
    return (
      <div role="status" className="sg-stack" style={{ padding: "calc(var(--u) * 1) 0" }}>
        <h3 className="sg-h3">Thank you. Your account has been received.</h3>
        <p>We read every one. If you were deceived or lost money, please also call the AARP Fraud Watch Network Helpline on 877-908-3360.</p>
        <button type="button" onClick={reset} className="sg-btn" style={{ alignSelf: "flex-start" }}>Send another</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="sg-form">
      <fieldset>
        <legend>I was</legend>
        {SHARE_ROLES.map(([value, label]) => (
          <label key={value} className="sg-radio"><input type="radio" name="sg-role" value={value} checked={role === value} onChange={() => setRole(value)} /><span>{label}</span></label>
        ))}
      </fieldset>
      <label className="sg-field"><span>Company or website involved <span>(optional)</span></span><input type="text" maxLength={200} value={company} onChange={(e) => setCompany(e.target.value)} /></label>
      <label className="sg-field"><span>What happened</span><textarea required minLength={10} maxLength={5000} rows={5} value={story} onChange={(e) => setStory(e.target.value)} /></label>
      <label className="sg-field"><span>Email, if you would like a reply <span>(optional)</span></span><input type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="sg-consent"><input type="checkbox" checked={consent} onChange={() => setConsent(!consent)} /><span>You may publish my account with my name and contact details removed.</span></label>
      {state === "failed" && <p role="alert" className="sg-sm sg-label-warn" style={{ fontWeight: 600 }}>That did not send. Please write a sentence or two about what happened and try again, or email info@texascemeterybrokers.com.</p>}
      <button type="submit" disabled={state === "sending"} className="sg-btn sg-btn-solid sg-btn-lg" style={{ alignSelf: "flex-start", border: 0 }}>{state === "sending" ? "Sending…" : "Send my account"}</button>
    </form>
  );
};

export default ScamShareForm;
