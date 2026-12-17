// Small dialog for admins to attach a branded Stripe payment button to any
// outgoing email. Creates a Stripe Checkout session via the create-payment-link
// edge function (kind: "custom") and injects a Georgia-styled CTA block into
// the editor. Uses the LIVE Stripe environment so real money is collected.
import { useState } from "react";
import { createPortal } from "react-dom";

import { Loader2, CreditCard, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { getPaymentsEnvironment } from "@/lib/paymentEnvironment";

interface Props {
  open: boolean;
  onClose: () => void;
  submissionId: string;
  recipientEmail: string;
  recipientName?: string | null | undefined;
  onAttach: (buttonHtml: string) => void;
}

const buildButtonHtml = (opts: { amountCents: number; description: string; url: string }) => {
  const dollars = (opts.amountCents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: opts.amountCents % 100 === 0 ? 0 : 2,
  });
  const desc = opts.description.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Use a centered table (max-width ~420px) so the block stays proportional
  // on laptop-width email views instead of stretching the full column.
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:20px auto;border-collapse:collapse;">
  <tr><td style="padding:0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" data-tcb-payment="1" style="width:420px;max-width:100%;border:1px solid #e7e2d8;border-radius:10px;background:#fbf7f1;font-family:Georgia,serif;color:#1f2937;">
      <tr><td style="padding:18px 22px;text-align:center;">
        <p style="margin:0 0 4px;font-family:Georgia,serif;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:#9a8f7a;">Secure Payment</p>
        <p style="margin:0 0 10px;font-family:Georgia,serif;font-size:14px;color:#1f2937;font-style:italic;line-height:1.4;">${desc}</p>
        <p style="margin:0 0 14px;font-family:Georgia,serif;font-size:24px;font-weight:600;color:#7c3a2e;letter-spacing:.02em;">${dollars}</p>
        <a href="${opts.url}" target="_blank" rel="noopener" style="display:inline-block;padding:11px 26px;background:#7c3a2e;color:#ffffff;text-decoration:none;font-family:Georgia,serif;font-size:13px;letter-spacing:.14em;text-transform:uppercase;border-radius:6px;font-weight:600;">Pay Securely</a>
        <p style="margin:12px 0 0;font-family:Georgia,serif;font-size:10px;color:#9a8f7a;font-style:italic;">Powered by Stripe · Texas Cemetery Brokers</p>
      </td></tr>
    </table>
  </td></tr>
</table>`.trim();
};

const PRESETS: { id: "starter" | "pro" | "custom_plus" | "set_your_price"; label: string; amount: number; desc: string }[] = [
  { id: "starter", label: "Starter", amount: 299, desc: "Starter listing — $299 upfront" },
  { id: "pro", label: "Pro", amount: 399, desc: "Pro listing — one-time upfront fee" },
  { id: "custom_plus", label: "Featured", amount: 499, desc: "Featured listing — one-time upfront fee" },
  { id: "set_your_price", label: "Set Your Own Price", amount: 799, desc: "Set Your Own Price listing — one-time upfront fee" },
];

const AttachPaymentButtonDialog = ({ open, onClose, submissionId, recipientEmail, recipientName, onAttach }: Props) => {
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [preset, setPreset] = useState<string | null>(null);

  if (!open) return null;

  const selectPreset = (p: (typeof PRESETS)[number]) => {
    setPreset(p.id);
    setAmount(String(p.amount));
    setDescription(p.desc);
  };


  const submit = async () => {
    const dollars = parseFloat(amount);
    const isStarter = preset === "starter";
    if (!isFinite(dollars) || (dollars <= 0 && !isStarter)) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }
    if (!description.trim()) {
      toast({ title: "Add a description so the customer knows what they're paying for", variant: "destructive" });
      return;
    }
    const amountCents = Math.round(dollars * 100);
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("create-payment-link", {
      body: {
        submissionId,
        kind: preset ? "listing_fee" : "custom",
        ...(preset && { listingTier: preset }),
        amountCents,
        description: description.trim(),
        recipientEmail,
        recipientName: recipientName || "",
        environment: getPaymentsEnvironment(),
      },
    });
    setLoading(false);
    if (error || (data as any)?.error || !(data as any)?.url) {
      toast({
        title: "Could not create payment link",
        description: error?.message || (data as any)?.error || "Unknown error",
        variant: "destructive",
      });
      return;
    }
    const html = buildButtonHtml({ amountCents, description: description.trim(), url: (data as any).url });
    onAttach(html);
    toast({ title: "Payment button attached", description: `${dollars.toFixed(2)} · ${description.trim()}` });
    setAmount("");
    setDescription("");
    setPreset(null);
    onClose();
  };


  // Rendered through a portal so the dialog is always centred in the
  // viewport — inside a long email thread the surrounding transformed /
  // scrolled containers pushed it far down the page.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center overflow-y-auto bg-black/50 p-4 py-10"
      onClick={onClose}
    >
      <div
        className="bg-background rounded-xl border border-border shadow-2xl w-full max-w-md p-5 space-y-4 my-auto"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-sm">Attach payment button</h3>
          </div>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-wide font-medium text-muted-foreground">Listing options</label>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p)}
                className={`text-left px-3 py-2 rounded border text-xs transition ${
                  preset === p.id
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-background hover:bg-muted text-muted-foreground"
                }`}
              >
                <span className="block font-medium text-foreground">{p.label}</span>
                <span className="block">{p.amount === 0 ? "$0 upfront" : `$${p.amount} one-time`}</span>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground">Or enter a custom amount below.</p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-wide font-medium text-muted-foreground">Amount (USD)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setPreset(null); }}
              placeholder="0.00"
              className="w-full text-sm pl-7 pr-3 py-2 rounded border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>


        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-wide font-medium text-muted-foreground">
            What is this payment for?
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Deed transfer & recording fee for Restland Memorial Park"
            rows={3}
            className="w-full text-sm px-3 py-2 rounded border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-primary resize-none"
          />
          <p className="text-[10px] text-muted-foreground">
            Shown on the Stripe checkout page and on the button in the email.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CreditCard className="w-3 h-3" />}
            {loading ? "Creating…" : "Create & attach"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );

};

export default AttachPaymentButtonDialog;
