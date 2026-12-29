import { reportLeadConversion } from "@/lib/adsConversions";
import { motion } from "framer-motion";
import { Phone, Mail, ArrowRight, Send } from "lucide-react";
import { useState } from "react";
import { formPage, useFormTimer } from "@/lib/formTimer";
import { useNavigate } from "@/lib/router-compat";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const ContactSection = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const formTimer = useFormTimer();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    setLoading(true);
    const submissionId = crypto.randomUUID();
    const { error } = await supabase.from("contact_submissions" as any).insert({
      id: submissionId,
      source: "contact",
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      message: form.message.trim(),
      state: "TX",
      inquiry_channel: "texas_contact",
      form_seconds: formTimer.seconds(),
      form_page: formPage(),
      created_at: new Date().toISOString(),
    });
    if (error) {
      toast({ title: "Something went wrong", description: "Please call or email us directly.", variant: "destructive" });
      setLoading(false);
      return;
    }
    const { error: emailError } = await supabase.functions.invoke("inquiry-notification-email", { body: { submission_id: submissionId } });
    if (emailError) console.warn("inquiry email failed", emailError);
    setForm({ name: "", email: "", phone: "", message: "" });
    setLoading(false);
    reportLeadConversion("buyer", submissionId);
    navigate("/thank-you");
  };


  return (
    <section id="contact" className="py-16 bg-gradient-sage">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
          >
            <p className="text-primary font-medium text-sm tracking-wide mb-3">Get In Touch</p>
            <h2 className="font-display text-3xl md:text-4xl text-foreground mb-4">
              Ready to buy or sell?
            </h2>
            <p className="text-muted-foreground mb-8 text-lg font-light leading-relaxed">
              Reach out today for a free, no-obligation consultation. We respond within 24 hours.
            </p>

            <div className="space-y-5 mb-8">
              <a
                href="tel:+12142304740"
                className="group flex items-center gap-4 text-foreground hover:text-primary transition-colors"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Call us</p>
                  <p className="font-display text-xl md:text-2xl">(214) 230-4740</p>
                </div>
              </a>
              <a
                href="mailto:info@texascemeterybrokers.com"
                className="group flex items-center gap-4 text-foreground hover:text-primary transition-colors"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email us</p>
                  <p className="font-medium text-lg">info@texascemeterybrokers.com</p>
                </div>
              </a>
            </div>

            <p className="text-xs text-muted-foreground">
              Serving all of Texas · Partner of Bayer Cemetery Brokers
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            <form {...formTimer.bind} onSubmit={handleSubmit} className="bg-card rounded-2xl p-8 shadow-soft space-y-4">
              <h3 className="font-display text-xl text-foreground mb-2">Send us a message</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Name *</label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" maxLength={100} />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Phone</label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(optional)" maxLength={20} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Email *</label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" maxLength={255} />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Message *</label>
                <Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what you're looking for — buying, selling, or just have a question..." rows={4} maxLength={1000} />
              </div>
              <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-full text-sm hover:opacity-90 transition-all disabled:opacity-50">
                {loading ? "Sending..." : "Send Message"}
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
