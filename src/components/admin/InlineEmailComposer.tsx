// Inline Gmail composer for use inside submission drawers / email threads.
// Sends via the `gmail-action` edge function so messages go out from
// info@texascemeterybrokers.com — without opening Gmail in a new tab.
// Pre-fills greeting ("Dear <first name>,") and a signature with the
// currently signed-in admin's name. Supports rich-text formatting
// (bold, italic, underline, bulleted/numbered lists, links) — sent as
// multipart/alternative so recipients see formatting in Gmail.
import { useEffect, useMemo, useRef, useState } from "react";
import { Send, X, Loader2, SpellCheck, Undo2, LayoutGrid, Maximize2, Minimize2, CreditCard, Sparkles, Save, Paperclip, FileText, FileSignature, FileSpreadsheet } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { REGIONS } from "@/lib/partnerPriceSheet";
import sheetLogo from "@/assets/price-sheet/logo.png.asset.json";
import sheetCover from "@/assets/price-sheet/cover.jpg.asset.json";
import sheetBack from "@/assets/price-sheet/back.jpg.asset.json";


import { supabase } from "@/integrations/supabase/client";
import { paCall, purchaseAgreementEmailBlock, normalizeFields as normalizePaFields, chargeTotals as paTotals } from "@/lib/purchaseAgreement";
import { useToast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { useAdminDisplayName } from "@/hooks/useAdminDisplayName";
import { cleanDisplayName } from "@/lib/displayName";
import RichTextEditor, { type RichTextEditorHandle } from "./RichTextEditor";
import ListingOptionsInlinePanel from "./ListingOptionsInlinePanel";
import ListingAgreementInlinePanel from "./ListingAgreementInlinePanel";
import FamilyTreeInlinePanel from "./FamilyTreeInlinePanel";
import { familyTreeSubject } from "@/lib/buildFamilyTreeBlock";
import { buildMortuarySheetEmailBlock } from "@/lib/buildListingOptionsBlock";
import AttachPaymentButtonDialog from "./AttachPaymentButtonDialog";

import type { EmailTemplate } from "@/lib/emailTemplates";

interface Props {
  to: string;
  defaultSubject?: string | undefined;
  threadId?: string | null | undefined;
  inReplyToGmailId?: string | null | undefined;
  recipientName?: string | null | undefined;
  /** Called after a successful send. Receives the active template id (if any). */
  onSent?: ((meta?: { templateId?: string | null }) => void) | undefined;
  /** Called when the user dismisses the composer. */
  onCancel?: (() => void) | undefined;
  /** Optional label override for the send button (e.g. "Send reply"). */
  sendLabel?: string | undefined;
  /** Optional preset templates to pick from. First one is loaded by default. */
  templates?: EmailTemplate[] | undefined;
  /** Force a specific template open on mount (e.g. the seller quote packet). */
  initialTemplateId?: string | null | undefined;
  /** Enables the "Attach payment button" action when set. */
  submissionId?: string | null | undefined;
  /** When provided, shows an "Attach plot cards" button (Texas buyer flow only). */
  buyerContext?: {
    id: string;
    name: string | null;
    email: string | null;
    cemetery: string | null;
    property_type?: string | null;
  } | null | undefined;
  /** When provided AND the "seller_listing_options" template is active, shows "Attach listing options". */
  sellerContext?: {
    id: string;
    name: string | null;
    email: string | null;
    cemetery: string | null;
    section: string | null;
    property_type: string | null;
    spaces: string | null;
    space_numbers?: string | null;
    lawn?: string | null;
    transfer_fee_amount?: number | string | null;
  } | null | undefined;
}

import { properFirstName } from "@/lib/properCase";

const firstName = (name?: string | null): string => {
  const clean = cleanDisplayName(name || "");
  const cased = properFirstName(clean);
  return cased || "there";
};


const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Convert plain text (templates) into safe HTML preserving paragraph + line breaks.
// Each non-empty block of text becomes one <p>; consecutive blank lines become
// empty <p><br></p> rows so the editor preserves room to type between the
// greeting and signature without inflating the gap between regular paragraphs.
// Every paragraph gets the same inline branded typography as the
// listing-options intro (Georgia 15px, slate #1f2937, 14px bottom margin).
// This keeps the greeting, closing, signature, and any user-typed lines
// visually consistent with the injected quote block across all email
// clients (Gmail, Outlook, Apple Mail) — none of which reliably inherit
// wrapper CSS into nested <p> tags.
const P_STYLE =
  "font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 14px;";
const textToHtml = (text: string): string => {
  if (!text) return "";
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const html: string[] = [];
  let paragraph: string[] = [];
  let blankCount = 0;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    html.push(`<p style="${P_STYLE}">${escapeHtml(paragraph.join("\n")).replace(/\n/g, "<br>")}</p>`);
    paragraph = [];
  };

  lines.forEach((line) => {
    if (line.trim() === "") {
      flushParagraph();
      blankCount += 1;
      return;
    }
    if (blankCount > 1) {
      for (let i = 1; i < blankCount; i += 1) html.push(`<p style="${P_STYLE}"><br></p>`);
    }
    blankCount = 0;
    paragraph.push(line);
  });
  flushParagraph();
  if (blankCount > 1) {
    for (let i = 1; i < blankCount; i += 1) html.push(`<p style="${P_STYLE}"><br></p>`);
  }
  return html.join("");
};


// Convert composer HTML to a readable plain-text fallback (text/plain MIME part).
const htmlToText = (html: string): string => {
  if (!html) return "";
  if (typeof window === "undefined") return html;
  const wrap = document.createElement("div");
  wrap.innerHTML = html;
  // Lists → "• " / "1. " prefixes
  wrap.querySelectorAll("ul > li").forEach((li) => {
    li.textContent = `• ${li.textContent ?? ""}`;
  });
  wrap.querySelectorAll("ol").forEach((ol) => {
    Array.from(ol.children).forEach((li, idx) => {
      li.textContent = `${idx + 1}. ${li.textContent ?? ""}`;
    });
  });
  // Block-level → newlines
  wrap.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  wrap.querySelectorAll("p, div, li, h1, h2, h3").forEach((el) => {
    el.append("\n");
  });
  const text = (wrap.textContent ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{7,}/g, "\n\n\n\n\n\n")
    .trim();
  return text;
};

const mergeInlineStyle = (el: HTMLElement, style: string) => {
  const current = el.getAttribute("style") || "";
  el.setAttribute("style", `${style}${current ? ` ${current}` : ""}`);
};

const isBlankBlock = (el: HTMLElement) => {
  if (el.querySelector("img,table,hr,ul,ol,blockquote")) return false;
  const withoutBreaks = el.innerHTML
    .replace(/&nbsp;/gi, " ")
    .replace(/<br\s*\/?>/gi, "")
    .trim();
  return withoutBreaks === "" && (el.textContent || "").replace(/\u00a0/g, " ").trim() === "";
};

const preserveTypedWhitespace = (root: HTMLElement) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent || parent.closest("table,style,script,pre,[data-listing-options='1']")) continue;
    if (/[\n\r]| {2,}/.test(node.nodeValue || "")) nodes.push(node);
  }

  nodes.forEach((node) => {
    const value = (node.nodeValue || "").replace(/\r\n?/g, "\n");
    const frag = document.createDocumentFragment();
    value.split("\n").forEach((part, idx) => {
      if (idx > 0) frag.appendChild(document.createElement("br"));
      frag.appendChild(document.createTextNode(part.replace(/ {2,}/g, (m) => ` ${"\u00a0".repeat(m.length - 1)}`)));
    });
    node.replaceWith(frag);
  });
};

// The editor preview gets spacing from CSS classes, but sent emails need inline
// styles. Normalize user-created blocks so blank lines and multiple spaces make
// it all the way to Gmail/Outlook instead of being collapsed by the email client.
const normalizeComposerHtmlForEmail = (rawHtml: string): string => {
  if (!rawHtml || typeof document === "undefined") return rawHtml;
  const root = document.createElement("div");
  root.innerHTML = rawHtml;

  root.querySelectorAll("p, div").forEach((node) => {
    const el = node as HTMLElement;
    if (el.closest("table,[data-listing-options='1']")) return;
    if (isBlankBlock(el)) {
      el.innerHTML = "&nbsp;";
      el.setAttribute(
        "style",
        "font-family:Georgia,serif;font-size:15px;line-height:14px;color:#1f2937;margin:0 0 14px;height:14px;",
      );
      return;
    }
    mergeInlineStyle(el, P_STYLE);
  });

  root.querySelectorAll("ul, ol").forEach((node) => {
    const el = node as HTMLElement;
    if (el.closest("table,[data-listing-options='1']")) return;
    mergeInlineStyle(el, "font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 14px;padding-left:22px;");
  });

  root.querySelectorAll("li").forEach((node) => {
    const el = node as HTMLElement;
    if (el.closest("table,[data-listing-options='1']")) return;
    mergeInlineStyle(el, "font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 6px;");
  });

  preserveTypedWhitespace(root);
  return root.innerHTML;
};

// Vogue-style branded shell wrapped around every outgoing email so replies from
// the submissions panel match the aesthetic of the plot-card emails: editorial
// masthead at the top, hairline divider, and an italic footer line.
const LOGO_URL = "https://www.texascemeterybrokers.com/__l5e/assets-v1/ba491ce8-b20f-42a1-a37e-059bb277ea85/hibiscus-coral.png";

const wrapInBrandedShell = (innerHtml: string): string => {
  if (!innerHtml || !innerHtml.trim()) return innerHtml;
  if (/data-tcb-shell="1"/.test(innerHtml)) return innerHtml; // never double-wrap
  return `
<div data-tcb-shell="1" style="font-family:Georgia,serif;width:100%;max-width:100%;margin:0;color:#1f2937;padding:24px 40px;background:#ffffff;box-sizing:border-box;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 18px;border-collapse:collapse;">
    <tr>
      <td style="text-align:center;padding:6px 0 14px;border-bottom:1px solid #e7e2d8;">
        <img src="${LOGO_URL}" alt="Texas Cemetery Brokers" width="44" height="44" style="display:inline-block;width:44px;height:44px;object-fit:contain;margin-bottom:8px;" />
        <p style="font-family:Georgia,serif;font-size:11px;letter-spacing:.32em;text-transform:uppercase;color:#7c3a2e;margin:0;font-weight:600;">Texas Cemetery Brokers</p>
        <p style="font-family:Georgia,serif;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#9a8f7a;margin:4px 0 0;font-style:italic;">Serving all of Texas</p>
      </td>
    </tr>
  </table>
  <div style="font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#1f2937;">${innerHtml}</div>
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:22px 0 0;border-collapse:collapse;">
    <tr>
      <td style="text-align:center;padding:14px 0 4px;border-top:1px solid #e7e2d8;">
        <p style="font-family:Georgia,serif;font-size:11px;color:#9a8f7a;margin:0;font-style:italic;letter-spacing:.04em;">texascemeterybrokers.com &middot; info@texascemeterybrokers.com</p>
      </td>
    </tr>
  </table>
</div>`.trim();
};

const InlineEmailComposer = ({
  to,
  defaultSubject = "",
  threadId,
  inReplyToGmailId,
  recipientName,
  onSent,
  onCancel,
  sendLabel = "Send",
  templates,
  initialTemplateId,
  submissionId,
  buyerContext,
  sellerContext,
}: Props) => {
  const { toast } = useToast();
  const adminName = useAdminDisplayName();
  const [subject, setSubject] = useState(defaultSubject);
  const [html, setHtml] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [bodyTouched, setBodyTouched] = useState(false);
  const [checking, setChecking] = useState(false);
  const [preCheckHtml, setPreCheckHtml] = useState<string | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [listingBlockInserted, setListingBlockInserted] = useState(false);
  const [laBlockInserted, setLaBlockInserted] = useState(false);
  const [laSignToken, setLaSignToken] = useState<string | null>(null);
  const [ftBlockInserted, setFtBlockInserted] = useState(false);
  // Real file attachments picked from the computer (or dropped onto the composer).
  const [fileAtts, setFileAtts] = useState<{ name: string; mime: string; size: number; base64: string }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [sheetBusy, setSheetBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // For replies, start with the plain greeting+signature so we don't
  // clobber the user's reply with a full template. Templates can still be
  // chosen from the picker below.
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    // A caller can demand a specific pack (e.g. the guided "Build and send
    // quote" action always opens the seller quote packet) so the broker can
    // never send a quote without filling in what the agreement and family
    // tree are generated from.
    initialTemplateId && templates?.some((t) => t.id === initialTemplateId)
      ? initialTemplateId
      : inReplyToGmailId ? null : (templates && templates.length ? templates[0]!.id : null),
  );

  const editorRef = useRef<RichTextEditorHandle | null>(null);

  const templateText = useMemo(() => {
    if (activeTemplateId && templates && templates.length) {
      const t = templates.find((x) => x.id === activeTemplateId);
      if (t) return t.body;
    }
    const greet = `Dear ${firstName(recipientName)},`;
    const nameBlock = adminName ? `${adminName}\nCemetery Salesperson\n` : "";
    const sig = `Best regards,\n\n${nameBlock}Texas Cemetery Brokers\nwww.texascemeterybrokers.com`;

    return `${greet}\n\n\n\n${sig}`;
  }, [recipientName, adminName, templates, activeTemplateId]);

  const templateHtml = useMemo(() => textToHtml(templateText), [templateText]);

  // Persistent draft: scoped to this recipient/thread so replies never get lost
  // when the drawer is closed. Stored in localStorage; cleared on successful send.
  const draftKey = useMemo(() => {
    const base = threadId || submissionId || to || "unknown";
    return `tcb:emailDraft:${inReplyToGmailId ? "reply" : "new"}:${base}`;
  }, [threadId, submissionId, to, inReplyToGmailId]);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);

  // Seed the editor on mount and whenever the template changes — but only
  // until the user starts editing. If a saved draft exists, restore it instead.
  useEffect(() => {
    if (bodyTouched) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const saved = JSON.parse(raw) as { subject?: string; html?: string; savedAt?: number };
        if (saved?.html) {
          setHtml(saved.html);
          editorRef.current?.setHtml(saved.html);
          if (saved.subject != null) setSubject(saved.subject);
          setBodyTouched(true);
          setDraftRestored(true);
          setDraftSavedAt(saved.savedAt ?? null);
          return;
        }
      }
    } catch { /* ignore */ }
    setHtml(templateHtml);
    editorRef.current?.setHtml(templateHtml);
  }, [templateHtml, bodyTouched, draftKey]);

  useEffect(() => {
    setSubject(defaultSubject);
  }, [defaultSubject]);

  // Auto-save draft in the background as the admin types.
  useEffect(() => {
    if (!bodyTouched) return;
    const t = setTimeout(() => {
      try {
        const payload = { subject, html, savedAt: Date.now() };
        localStorage.setItem(draftKey, JSON.stringify(payload));
        setDraftSavedAt(payload.savedAt);
      } catch { /* quota / private mode — ignore */ }
    }, 1200);
    return () => clearTimeout(t);
  }, [subject, html, bodyTouched, draftKey]);

  const clearDraft = () => {
    try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
    setDraftSavedAt(null);
    setDraftRestored(false);
  };

  const saveDraft = () => {
    try {
      const payload = { subject, html, savedAt: Date.now() };
      localStorage.setItem(draftKey, JSON.stringify(payload));
      setDraftSavedAt(payload.savedAt);
      toast({ title: "Draft saved", description: "It will be here next time you open this thread." });
    } catch {
      toast({ title: "Couldn't save draft", variant: "destructive" });
    }
  };

  const discardDraft = () => {
    clearDraft();
    setHtml(templateHtml);
    editorRef.current?.setHtml(templateHtml);
    setBodyTouched(false);
    toast({ title: "Draft discarded" });
  };


  const quoteSubjectFor = (cemetery?: string | null) => {
    const c = (cemetery || "").trim();
    return c
      ? `Your Property Valuation is Complete - Listing Offer for ${c}`
      : `Your Property Valuation is Complete - Listing Offer`;
  };

  const applyTemplate = (id: string) => {
    // Picking a template is an explicit reset: any saved draft for this thread
    // must go, otherwise the restore effect below immediately puts it back and
    // "Blank" looks like it kept the previous email.
    clearDraft();
    if (id === "__blank__") {
      setActiveTemplateId(null);
      // Wipe the body back to just the greeting + signature — a template that
      // was loaded earlier must not linger in the editor.
      const greet = `Dear ${firstName(recipientName)},`;
      const nameBlock = adminName ? `${adminName}\nCemetery Salesperson\n` : "";
      const sig = `Best regards,\n\n${nameBlock}Texas Cemetery Brokers\nwww.texascemeterybrokers.com`;
      const blank = textToHtml(`${greet}\n\n\n\n${sig}`);
      setHtml(blank);
      editorRef.current?.setHtml(blank);
      setBodyTouched(false);
      setListingBlockInserted(false);
      setLaBlockInserted(false);
      setLaSignToken(null);
      setFtBlockInserted(false);
      return;
    }
    const t = templates?.find((x) => x.id === id);
    if (!t) return;
    setActiveTemplateId(id);
    const next = textToHtml(t.body);
    setHtml(next);
    editorRef.current?.setHtml(next);
    setBodyTouched(false);
    setListingBlockInserted(false);
    setLaBlockInserted(false);
    setLaSignToken(null);
    setFtBlockInserted(false);
    if (id === "seller_family_tree") {
      setSubject(familyTreeSubject(sellerContext?.cemetery));
    }
    if (id === "seller_listing_options") {
      setSubject(quoteSubjectFor(sellerContext?.cemetery));
    }
    if (id === "seller_listing_agreement") {
      setSubject(
        `Your Listing Agreement${sellerContext?.cemetery ? ` for ${sellerContext.cemetery}` : ""} — ready to sign`,
      );
    }
  };


  /** Insert (or replace) the quote block and return the resulting HTML. */
  const insertQuoteBlock = (blockHtml: string, intro?: string | null) => {
    const current = editorRef.current?.getHtml() ?? html;
    const withoutOldIntro = current.replace(/<p data-ai-quote-intro="1"[^>]*>[\s\S]*?<\/p>/g, "");
    const stripped = withoutOldIntro.replace(
      /<div data-listing-options="1"[\s\S]*?<\/div>\s*(<p><br><\/p>)?/g,
      "",
    );
    editorRef.current?.setHtml(stripped);
    const introHtml = intro?.trim()
      ? `<p data-ai-quote-intro="1" style="${P_STYLE}">${escapeHtml(intro.trim()).replace(/\n/g, "<br>")}</p>`
      : "";
    editorRef.current?.insertHtmlBeforeSignature(introHtml + blockHtml);
    const next = editorRef.current?.getHtml() ?? blockHtml;
    setHtml(next);
    setBodyTouched(true);
    setListingBlockInserted(true);
    setSubject(quoteSubjectFor(sellerContext?.cemetery));
    return next;
  };

  /** Insert (or replace) the buyer's purchase agreement signing / payment block. */
  const insertPurchaseAgreement = async () => {
    const buyerId = buyerContext?.id ?? submissionId;
    if (!buyerId) return;
    try {
      const { data } = await supabase.from("purchase_agreements").select("id,status,fields,payment_url,sign_token")
        .eq("buyer_submission_id", buyerId).is("deleted_at", null).neq("status", "void").order("created_at", { ascending: false }).limit(1);
      const pa: any = data?.[0];
      if (!pa) { sonnerToast.error("No purchase agreement yet — match this buyer to a seller at the bottom of their record first."); return; }
      const f = normalizePaFields(pa.fields);
      let block: string;
      if (pa.status === "countersigned" && pa.sign_token) {
        const v = await paCall<{ payment_url: string | null; payment_amount: number; payment_purpose: string }>({ action: "get", token: pa.sign_token });
        block = purchaseAgreementEmailBlock({ url: v.payment_url || `https://www.texascemeterybrokers.com/purchase-agreement/${pa.sign_token}`, cemetery: f.property.cemetery, total: v.payment_amount, kind: v.payment_url ? (v.payment_purpose === "deposit" ? "deposit" : "pay") : "copy" });
      }
      else if (["draft", "sent", "viewed"].includes(pa.status)) {
        const r = await paCall<{ sign_url: string }>({ action: "link", id: pa.id, to: f.purchaser.email || to });
        block = purchaseAgreementEmailBlock({ url: r.sign_url, cemetery: f.property.cemetery, total: paTotals(f.charges).totalDue, kind: "sign" });
      } else { sonnerToast.error(pa.status === "paid" ? "This buyer has already paid." : "The buyer has signed — countersign it on their record to send the payment link."); return; }
      const holder = document.createElement("div");
      holder.innerHTML = editorRef.current?.getHtml() ?? html;
      holder.querySelectorAll('[data-purchase-agreement="1"]').forEach((n) => n.remove());
      editorRef.current?.setHtml(holder.innerHTML);
      editorRef.current?.insertHtmlBeforeSignature(block);
      setHtml(editorRef.current?.getHtml() ?? html);
      setBodyTouched(true);
      sonnerToast.success("Purchase agreement added to the email");
    } catch (e) { sonnerToast.error((e as Error).message); }
  };

  /** Insert (or replace) the mortuary Available Property List block. */
  const insertMortuarySheet = () => {
    const current = editorRef.current?.getHtml() ?? html;
    const holder = document.createElement("div");
    holder.innerHTML = current;
    holder.querySelectorAll('[data-mortuary-sheet="1"]').forEach((n) => n.remove());
    editorRef.current?.setHtml(holder.innerHTML);
    editorRef.current?.insertHtmlBeforeSignature(buildMortuarySheetEmailBlock());
    const next = editorRef.current?.getHtml() ?? html;
    setHtml(next);
    setBodyTouched(true);
  };

  // `htmlOverride` lets a panel insert a block and send it in the same click
  // (React state updates are async, so the fresh HTML is passed straight in).
  const send = async (htmlOverride?: unknown) => {
    const outHtml = typeof htmlOverride === "string" && htmlOverride ? htmlOverride : html;
    const plain = htmlToText(outHtml);
    if (!plain.trim()) {
      toast({ title: "Message is empty", variant: "destructive" });
      return;
    }
    setSending(true);
    const normalizedHtml = normalizeComposerHtmlForEmail(outHtml);
    // Quote emails (listing-options block already includes brand header/footer)
    // ship without the extra masthead shell to avoid double branding.
    const hasListingBlock = /data-listing-options="1"/.test(normalizedHtml);
    // The family-tree block is fully branded too — keep the marker intact and
    // don't wrap it in a second masthead.
    const hasFamilyTree = /data-family-tree="1"/.test(normalizedHtml);
    const brandedHtml = hasListingBlock || hasFamilyTree ? normalizedHtml : wrapInBrandedShell(normalizedHtml);
    const { data, error } = await supabase.functions.invoke("gmail-action", {
      body: {
        action: "send",
        to,
        subject: subject || "(no subject)",
        body: plain,
        htmlBody: brandedHtml,
        attachments: fileAtts.length
          ? fileAtts.map((f) => ({ filename: f.name, mimeType: f.mime, contentBase64: f.base64 }))
          : undefined,
        threadId: threadId || undefined,
        inReplyToGmailId: inReplyToGmailId || undefined,
        submissionId: submissionId ?? sellerContext?.id ?? buyerContext?.id ?? undefined,
        actorName: adminName || undefined,
      },
    });
    setSending(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Send failed",
        description: error?.message || (data as any)?.error || "Unknown error",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Email sent",
      description: (data as any)?.fallbackUsed
        ? `Sent to ${to} using the backup mailbox while info@ recovers.`
        : `Sent to ${to}`,
    });
    setFileAtts([]);
    // If a listing-options quote block was inserted OR the seller_listing_options
    // template was used, stamp the submission's quote_sent_at so it moves to the
    // "Quoted" pipeline stage / gets the quoted tag.
    try {
      const isQuoteSend =
        (hasListingBlock || listingBlockInserted || activeTemplateId === "seller_listing_options") &&
        sellerContext?.id;
      if (isQuoteSend) {
        await supabase
          .from("contact_submissions")
          .update({ quote_sent_at: new Date().toISOString() })
          .eq("id", sellerContext!.id);
        // An AI-prepared revised quote carries its explanation separately: the
        // quote email above is exactly the generator's output, and the short
        // explanation follows as its own email in the same thread.
        const { data: sub } = await supabase.from("contact_submissions").select("quote_message").eq("id", sellerContext!.id).maybeSingle();
        const note = String((sub as any)?.quote_message ?? "").trim();
        if (note && hasListingBlock) {
          const sentThread = (data as any)?.threadId || threadId || undefined;
          const noteHtml = wrapInBrandedShell(`<p style="${P_STYLE}">${escapeHtml(note).replace(/\n/g, "<br>")}</p>`);
          const { data: d2, error: e2 } = await supabase.functions.invoke("gmail-action", {
            body: { action: "send", to, subject: `Re: ${subject || "Your revised quote"}`, body: note, htmlBody: noteHtml,
              threadId: sentThread, submissionId: sellerContext!.id, actorName: adminName ? `AI agent (approved by ${adminName})` : "AI agent" },
          });
          if (e2 || (d2 as any)?.error) toast({ title: "Quote sent, but the explanation email failed", description: e2?.message || (d2 as any)?.error, variant: "destructive" });
          else await supabase.from("contact_submissions").update({ quote_message: null }).eq("id", sellerContext!.id);
        }
      }
    } catch (e) {
      console.warn("quote_sent_at update failed", e);
    }
    // If a listing agreement sign-link was inserted, mark that contract as sent
    // so the panel status reflects it (same as the old email button did).
    try {
      if (laBlockInserted && laSignToken) {
        const nowIso = new Date().toISOString();
        await supabase
          .from("contracts" as any)
          .update({ status: "sent", sent_at: nowIso })
          .eq("sign_token", laSignToken);
        // Mirror the old "send contract link" behaviour: the submission is only
        // marked as having the agreement issued once it has actually gone out.
        if (sellerContext?.id) {
          await supabase
            .from("contact_submissions")
            .update({ la_issued_at: nowIso })
            .eq("id", sellerContext.id);
        }
      }
    } catch (e) {
      console.warn("contract sent_at update failed", e);
    }
    // If the family-tree block went out, stamp questionsSentAt on the
    // submission so the pipeline shows "Tree sent", the 24h reminder job picks
    // it up, and the paperwork panel reflects it — same as the standalone
    // ownership-questions email.
    try {
      const targetId = sellerContext?.id ?? submissionId;
      if (ftBlockInserted && targetId) {
        const nowIso = new Date().toISOString();
        const { data: row } = await supabase
          .from("contact_submissions")
          .select("ownership_answers, customer_profile_id, name")
          .eq("id", targetId)
          .maybeSingle();
        const prev = ((row?.ownership_answers ?? {}) as Record<string, unknown>);
        await supabase
          .from("contact_submissions")
          .update({ ownership_answers: { ...prev, questionsSentAt: nowIso } as never })
          .eq("id", targetId);
        if ((row as any)?.customer_profile_id) {
          await supabase.from("customer_activity_log" as any).insert({
            customer_profile_id: (row as any).customer_profile_id,
            submission_id: targetId,
            actor_name: adminName || "Staff",
            action_type: "family_tree_sent",
            action_summary: "Family tree / ownership questionnaire emailed to the seller",
          });
        }
      }
    } catch (e) {
      console.warn("family tree sent stamp failed", e);
    }
    // Log AI-drafted email + admin edits for future training. Best-effort.
    try {
      const training = aiTrainingRef.current;
      if (training) {
        const finalPlain = plain;
        const latest = training.latestDraft || "";
        // Simple length-based delta as a first-pass "edit distance" signal.
        const editDelta = Math.abs(finalPlain.length - latest.length);
        const { data: authData } = await supabase.auth.getUser();
        await supabase.from("ai_draft_edits" as any).insert({
          actor_user_id: authData?.user?.id ?? null,
          actor_name: adminName || null,
          submission_id: submissionId ?? null,
          recipient_email: to,
          recipient_name: recipientName ?? null,
          subject: subject || null,
          template_id: activeTemplateId,
          original_instructions: training.originalInstructions || null,
          revision_instructions: training.revisions.map((r) => ({
            instructions: r.instructions,
            at: r.at,
          })),
          original_draft: training.originalDraft,
          latest_ai_draft: latest,
          final_sent_text: finalPlain,
          was_sent: true,
          edit_distance: editDelta,
        });
      }
    } catch (e) {
      console.warn("ai_draft_edits log failed", e);
    }
    aiTrainingRef.current = null;
    setAiHasDraft(false);
    setHtml(templateHtml);
    editorRef.current?.setHtml(templateHtml);
    setBodyTouched(false);
    clearDraft();
    onSent?.({ templateId: activeTemplateId });
  };

  const checkGrammar = async () => {
    const plain = htmlToText(html);
    if (!plain.trim() || checking) return;
    setChecking(true);
    const originalHtml = html;
    const { data, error } = await supabase.functions.invoke("proofread-email", {
      body: { body: plain, subject },
    });
    setChecking(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Grammar check failed",
        description: error?.message || (data as any)?.error || "Unknown error",
        variant: "destructive",
      });
      return;
    }
    const corrected = (data as any)?.corrected as string;
    const changed = (data as any)?.changed as boolean;
    if (!corrected) return;
    if (!changed) {
      toast({ title: "Looks good", description: "No grammar issues found." });
      return;
    }
    setPreCheckHtml(originalHtml);
    const correctedHtml = textToHtml(corrected);
    setHtml(correctedHtml);
    editorRef.current?.setHtml(correctedHtml);
    setBodyTouched(true);
    toast({ title: "Grammar updated", description: "Formatting was reflowed. Click Undo to revert." });
  };

  const undoGrammar = () => {
    if (preCheckHtml === null) return;
    setHtml(preCheckHtml);
    editorRef.current?.setHtml(preCheckHtml);
    setPreCheckHtml(null);
  };

  const [expanded, setExpanded] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInstructions, setAiInstructions] = useState("");
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiHasDraft, setAiHasDraft] = useState(false);
  // Learning signal: keep the original AI draft, every revision instruction,
  // and the latest AI-produced draft so we can log admin edits on send.
  const aiTrainingRef = useRef<{
    originalDraft: string;
    originalInstructions: string;
    revisions: Array<{ instructions: string; draft: string; at: string }>;
    latestDraft: string;
  } | null>(null);

  const draftWithAI = async () => {
    if (aiDrafting) return;
    setAiDrafting(true);
    // Pull recent messages in this thread for context (best-effort).
    let thread: Array<{ from: string; subject?: string; body: string }> = [];
    try {
      const addr = (to || "").trim().toLowerCase();
      if (addr) {
        const { data } = await supabase
          .from("email_messages" as any)
          .select("from_email, subject, body_text, snippet, received_at")
          .or(`from_email.ilike.%${addr}%,to_email.ilike.%${addr}%`)
          .order("received_at", { ascending: true })
          .limit(40);
        thread = ((data as any[]) || []).map((m) => {
          const addrLc = (m.from_email || "").toLowerCase();
          const ours = addrLc.includes("texascemeterybrokers");
          return {
            from: ours ? "us" : "them",
            subject: m.subject || undefined,
            body: (m.body_text || m.snippet || "").slice(0, 6000),

          };
        });
      }
    } catch { /* non-fatal */ }

    // If a draft already exists in the editor and the admin is asking for
    // revisions, include the current draft so the model edits it rather than
    // starting from scratch.
    const currentPlain = (editorRef.current?.getHtml() ?? html)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    const revisionInstructions = aiHasDraft && currentPlain
      ? `You previously drafted the reply below. Revise it per the admin's edit instructions. Keep everything the admin didn't ask to change. Output the full revised reply as plain text.\n\nCURRENT DRAFT:\n${currentPlain}\n\nEDIT INSTRUCTIONS:\n${aiInstructions || "(polish and tighten)"}`
      : aiInstructions;

    const { data, error } = await supabase.functions.invoke("draft-email-reply", {
      body: {
        recipientName,
        recipientEmail: to,
        adminName,
        subject,
        instructions: revisionInstructions,
        thread,
        submissionId,
      },
    });
    setAiDrafting(false);
    if (error || (data as any)?.error) {
      toast({
        title: "AI draft failed",
        description: error?.message || (data as any)?.error || "Unknown error",
        variant: "destructive",
      });
      return;
    }
    const draft = (data as any)?.draft as string;
    if (!draft) return;
    const nextHtml = textToHtml(draft);
    setHtml(nextHtml);
    editorRef.current?.setHtml(nextHtml);
    setBodyTouched(true);
    // Track for learning signal.
    const nowIso = new Date().toISOString();
    if (!aiTrainingRef.current) {
      aiTrainingRef.current = {
        originalDraft: draft,
        originalInstructions: aiInstructions || "",
        revisions: [],
        latestDraft: draft,
      };
    } else {
      aiTrainingRef.current.revisions.push({
        instructions: aiInstructions || "(polish and tighten)",
        draft,
        at: nowIso,
      });
      aiTrainingRef.current.latestDraft = draft;
    }
    setAiHasDraft(true);
    setAiInstructions("");
    // Panel stays open so the admin can iterate on the draft.
    toast({ title: aiHasDraft ? "Draft updated" : "AI draft ready", description: "Review, edit, or ask for more changes." });
  };

  /** Builds today's price sheet from the live records and attaches it as a PDF. */
  const attachPriceSheet = async (region: string | null) => {
    if (sheetBusy) return;
    setSheetBusy(true);
    try {
      const { priceSheetAttachment } = await import("@/lib/priceSheetPdf");
      const file = await priceSheetAttachment(region, { base: window.location.origin, logo: sheetLogo.url, cover: sheetCover.url, back: sheetBack.url });
      // A second click swaps the sheet for a fresh one rather than attaching it twice.
      setFileAtts((prev) => [...prev.filter((f) => !/^Texas Cemetery Brokers Price Sheet/.test(f.name)), { name: file.name, mime: file.mime, size: file.size, base64: file.base64 }]);
      toast({ title: "Price sheet attached", description: `${file.properties} properties, checked against the live records just now.` });
    } catch (e) {
      toast({ title: "Price sheet not attached", description: e instanceof Error ? e.message : "It could not be prepared. Try again.", variant: "destructive" });
    } finally {
      setSheetBusy(false);
    }
  };

  /** Read files picked from Finder/Explorer (or dropped in) as base64 for Gmail. */
  const addFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    const MAX = 20 * 1024 * 1024;
    for (const f of files) {
      if (f.size > MAX) {
        toast({ title: `${f.name} is too large`, description: "Max 20 MB per attachment.", variant: "destructive" });
        continue;
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(f);
      }).catch(() => "");
      if (!base64) {
        toast({ title: `Could not read ${f.name}`, variant: "destructive" });
        continue;
      }
      setFileAtts((prev) => [...prev, { name: f.name, mime: f.type || "application/octet-stream", size: f.size, base64 }]);
    }
  };

  const removeFileAtt = (idx: number) => setFileAtts((prev) => prev.filter((_, i) => i !== idx));

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); if (!dragOver) setDragOver(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        setDragOver(false);
        void addFiles(e.dataTransfer.files);
      }}
      className={
        (expanded
          ? "fixed inset-4 z-50 rounded-xl border border-primary/30 bg-background p-5 shadow-2xl flex flex-col gap-3 overflow-hidden"
          : "mt-2 rounded-lg border border-primary/30 bg-background p-3 space-y-2") +
        (dragOver ? " ring-2 ring-primary/60" : "")
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] uppercase tracking-wide font-bold text-primary">
          {inReplyToGmailId ? "Reply in this thread" : "New email"} · from info@texascemeterybrokers.com
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="hidden lg:inline-flex text-muted-foreground hover:text-foreground"
            title={expanded ? "Exit full screen" : "Expand to full screen"}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-muted-foreground hover:text-foreground"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">To:</span> {to}
      </div>
      {templates && templates.length >= 1 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground mr-1">Template:</span>
          <button
            type="button"
            onClick={() => applyTemplate("__blank__")}
            className={`text-[10px] font-medium px-2 py-1 rounded-full border transition-colors ${
              activeTemplateId === null
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border hover:bg-muted"
            }`}
            title="Blank (greeting + signature only)"
          >
            Blank
          </button>
          {templates.map((t) => {
            // The seller pack drives the whole downstream run, so it is called
            // out visually rather than sitting in the row like any other note.
            const isPack = t.id === "seller_listing_options";
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t.id)}
                className={`text-[10px] font-medium px-2 py-1 rounded-full border transition-colors inline-flex items-center gap-1 ${
                  activeTemplateId === t.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : isPack
                      ? "bg-primary/10 text-primary border-primary/50 ring-1 ring-primary/30 hover:bg-primary/20"
                      : "bg-background text-foreground border-border hover:bg-muted"
                }`}
                title={`Load: ${t.label}`}
              >
                {isPack && <Sparkles className="w-3 h-3" />}
                {t.label}
              </button>
            );
          })}
        </div>
      )}
      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Subject"
        className="w-full text-xs px-2 py-1.5 rounded border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-primary"
      />
      {sellerContext && activeTemplateId === "seller_listing_options" && (
        <ListingOptionsInlinePanel
          seller={sellerContext}
          hasGenerated={listingBlockInserted}
          sending={sending}
          onGenerated={async (blockHtml) => { insertQuoteBlock(blockHtml); }}
          onGeneratedAndSend={async (blockHtml) => {
            const next = insertQuoteBlock(blockHtml);
            await send(next);
          }}
        />
      )}
      {(sellerContext || submissionId) && activeTemplateId === "seller_family_tree" && (
        <FamilyTreeInlinePanel
          seller={{
            id: (sellerContext?.id ?? submissionId)!,
            name: sellerContext?.name ?? recipientName ?? null,
            cemetery: sellerContext?.cemetery ?? null,
          }}
          hasGenerated={ftBlockInserted}
          onGenerated={(blockHtml) => {
            // Replace any previous family-tree block, keep the signature.
            const current = editorRef.current?.getHtml() ?? html;
            const holder = document.createElement("div");
            holder.innerHTML = current;
            holder.querySelectorAll('[data-family-tree="1"]').forEach((n) => n.remove());
            editorRef.current?.setHtml(holder.innerHTML);
            editorRef.current?.insertHtmlBeforeSignature(blockHtml);
            const next = editorRef.current?.getHtml() ?? blockHtml;
            setHtml(next);
            setBodyTouched(true);
            setFtBlockInserted(true);
            setSubject(familyTreeSubject(sellerContext?.cemetery));
          }}
        />
      )}
      {sellerContext && activeTemplateId === "seller_listing_agreement" && (
        <ListingAgreementInlinePanel
          seller={sellerContext}
          hasGenerated={laBlockInserted}
          onGenerated={(blockHtml, meta) => {
            // Generating the agreement replaces the whole body: only the
            // signature (and any quoted history) is kept, so the admin never
            // has to hand-delete whatever was already typed in the box.
            const current = editorRef.current?.getHtml() ?? html;
            const SIG_RE = /\b(best regards|warm regards|kind regards|sincerely|thank(s| you)|cheers|regards)\b/i;
            const holder = document.createElement("div");
            holder.innerHTML = current;
            const blocks = Array.from(holder.children) as HTMLElement[];
            const sigIdx = blocks.findIndex((b) => SIG_RE.test(b.textContent || ""));
            const keep = sigIdx >= 0
              ? blocks.slice(sigIdx).map((b) => b.outerHTML).join("")
              : "";
            editorRef.current?.setHtml(keep);
            editorRef.current?.insertHtmlBeforeSignature(blockHtml);
            const next = editorRef.current?.getHtml() ?? blockHtml;
            setHtml(next);
            setBodyTouched(true);
            setLaBlockInserted(true);
            setLaSignToken(meta.signToken);
            // Always correct the subject line when the agreement goes in — it
            // must match the contract email, not whatever the thread inherited.
            setSubject(
              `Your Listing Agreement${sellerContext?.cemetery ? ` for ${sellerContext.cemetery}` : ""} — ready to sign`,
            );
          }}
        />
      )}
      <div className={expanded ? "flex-1 min-h-0 overflow-auto" : ""}>
        <RichTextEditor
          ref={editorRef}
          initialHtml={html}
          onChange={(next) => {
            setHtml(next);
            setBodyTouched(true);
          }}
          placeholder="Write your message…"
          minHeight={expanded ? 520 : 200}
        />
      </div>
      {aiOpen && (
        <div className="rounded-lg border border-violet-500/40 bg-violet-50/50 dark:bg-violet-950/20 p-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-bold text-violet-700 dark:text-violet-300">
              <Sparkles className="w-3 h-3" />
              {aiHasDraft ? "Revise draft with AI" : "Draft with AI"}
            </div>
            {aiHasDraft && (
              <button
                type="button"
                onClick={() => { setAiHasDraft(false); setAiInstructions(""); aiTrainingRef.current = null; }}
                className="text-[10px] font-medium text-violet-700 dark:text-violet-300 hover:underline"
                title="Discard AI context and start a new draft prompt"
              >
                Start over
              </button>
            )}
          </div>
          <textarea
            value={aiInstructions}
            onChange={(e) => setAiInstructions(e.target.value)}
            rows={aiHasDraft ? 3 : 4}
            placeholder={
              aiHasDraft
                ? `Tell the AI what to change. Example:\n"Make it shorter."\n"Add a line offering a phone call this week."\n"Drop the paragraph about pricing."`
                : `Tell the AI how to reply. Example:\n"Reply in 2 short paragraphs. Say we have 2 spaces at Bluebonnet for $4,200 each, transfer fee $595. Ask if they want to schedule a call."\n\nLeave blank to just reply naturally to their last message.`
            }
            className="w-full text-xs px-2 py-1.5 rounded border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-violet-500 resize-y"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => { setAiOpen(false); setAiInstructions(""); }}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-border bg-background hover:bg-muted"
            >
              Close
            </button>
            <button
              type="button"
              onClick={draftWithAI}
              disabled={aiDrafting || (aiHasDraft && !aiInstructions.trim())}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1 rounded-full bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {aiDrafting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              {aiDrafting
                ? (aiHasDraft ? "Revising…" : "Drafting…")
                : (aiHasDraft ? "Apply edits" : "Generate draft")}
            </button>
          </div>
        </div>
      )}
      {fileAtts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {fileAtts.map((f, i) => (
            <span
              key={`${f.name}-${i}`}
              className="inline-flex items-center gap-1.5 max-w-[220px] text-[11px] px-2 py-1 rounded-full border border-border bg-muted/50"
              title={f.name}
            >
              <Paperclip className="w-3 h-3 shrink-0" />
              <span className="truncate">{f.name}</span>
              <span className="text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
              <button type="button" onClick={() => removeFileAtt(i)} className="text-muted-foreground hover:text-foreground shrink-0" title="Remove">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-end gap-2 flex-wrap">
        {draftRestored && (
          <span className="mr-auto inline-flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Draft restored
            <button
              type="button"
              onClick={discardDraft}
              className="underline underline-offset-2 hover:text-amber-800"
              title="Discard saved draft and start from the template"
            >
              Discard
            </button>
          </span>
        )}
        {!draftRestored && draftSavedAt && (
          <span className="mr-auto text-[11px] text-muted-foreground">
            Draft saved {new Date(draftSavedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
          </span>
        )}
        <button
          type="button"
          onClick={saveDraft}
          disabled={!htmlToText(html).trim()}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted disabled:opacity-50"
          title="Save this draft so it isn't lost when you close the panel"
        >
          <Save className="w-3 h-3" />
          Save draft
        </button>
        <button
          type="button"
          onClick={() => setAiOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
            aiOpen
              ? "border-violet-600 bg-violet-600 text-white"
              : "border-violet-500/40 text-violet-700 bg-violet-50 hover:bg-violet-100 dark:text-violet-300 dark:bg-violet-950/30 dark:hover:bg-violet-950/50"
          }`}
          title="Draft this reply with AI"
        >
          <Sparkles className="w-3 h-3" />
          Draft with AI
        </button>

        {(buyerContext?.id || submissionId) && (
          <button
            type="button"
            onClick={insertPurchaseAgreement}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted"
            title="Insert this buyer's purchase agreement signing link (or payment link once countersigned)"
          >
            <FileSignature className="w-3 h-3" />
            Attach purchase agreement
          </button>
        )}
        <button
          type="button"
          onClick={insertMortuarySheet}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted"
          title="Insert the Available Property List we send to mortuaries (a repeat click replaces the existing block)"
        >
          <FileText className="w-3 h-3" />
          Include mortuary sheet
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={sheetBusy}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted disabled:opacity-60"
              title="Attach the current price sheet as a PDF, with a map link beside every property"
            >
              {sheetBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileSpreadsheet className="w-3 h-3" />}
              {sheetBusy ? "Preparing price sheet…" : "Attach price sheet"}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-xs">Which area?</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => { void attachPriceSheet(null); }}>All Texas</DropdownMenuItem>
            {REGIONS.map((r) => (
              <DropdownMenuItem key={r.code} onSelect={() => { void attachPriceSheet(r.code); }}>{r.name}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted"
          title="Attach a file from your computer (or drag and drop one onto this composer)"
        >
          <Paperclip className="w-3 h-3" />
          Attach file
        </button>
        {submissionId && (
          <button
            type="button"
            onClick={() => setPaymentDialogOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-emerald-600/40 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/30"
            title="Attach a Stripe payment button for any amount"
          >
            <CreditCard className="w-3 h-3" />
            Attach payment
          </button>
        )}
        {preCheckHtml !== null && (
          <button
            type="button"
            onClick={undoGrammar}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted"
            title="Revert grammar changes"
          >
            <Undo2 className="w-3 h-3" /> Undo
          </button>
        )}
        <button
          type="button"
          onClick={checkGrammar}
          disabled={checking || !htmlToText(html).trim()}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 disabled:opacity-50"
          title="Proofread with AI"
        >
          {checking ? <Loader2 className="w-3 h-3 animate-spin" /> : <SpellCheck className="w-3 h-3" />}
          {checking ? "Checking…" : "Check grammar"}
        </button>
        <button
          type="button"
          onClick={send}
          disabled={sending || sheetBusy || !htmlToText(html).trim()}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {sending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
          {sending ? "Sending…" : sendLabel}
        </button>
      </div>
      {submissionId && (
        <AttachPaymentButtonDialog
          open={paymentDialogOpen}
          onClose={() => setPaymentDialogOpen(false)}
          submissionId={submissionId}
          recipientEmail={to}
          recipientName={recipientName}
          onAttach={(buttonHtml) => {
            const y = window.scrollY;
            editorRef.current?.insertHtmlAtCursor(buttonHtml);
            setHtml(editorRef.current?.getHtml() ?? html);
            setBodyTouched(true);
            // Preserve the user's scroll position — inserting a tall block
            // into a contentEditable can cause the browser to auto-scroll
            // to the newly inserted node. Restore across two frames so the
            // React re-render and any focus() calls don't jump the page.
            requestAnimationFrame(() => {
              window.scrollTo({ top: y });
              requestAnimationFrame(() => window.scrollTo({ top: y }));
            });
          }}
        />
      )}
    </div>
  );
};

export default InlineEmailComposer;
