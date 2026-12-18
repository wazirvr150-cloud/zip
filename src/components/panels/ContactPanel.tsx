import { useEffect, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Github, Linkedin, Mail, Phone, Send } from 'lucide-react';
import { PORTFOLIO_PROFILE, PROJECT_EXHIBITIONS } from '../../data/portfolioData';

type DeliveryStatus = 'delivered' | 'unconfigured_fallback';

interface SubmitReceipt {
  id: string;
  receivedAt: string;
  deliveryStatus: DeliveryStatus;
  name: string;
  email: string;
  topic: string;
  message: string;
}

export default function ContactPanel() {
  const { contact, closingQuote, fullName } = PORTFOLIO_PROFILE;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Internship Opportunity');
  const [message, setMessage] = useState('');

  const [deliveryConfigured, setDeliveryConfigured] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<SubmitReceipt | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/contact/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.deliveryConfigured === 'boolean') {
          setDeliveryConfigured(data.deliveryConfigured);
        }
      })
      .catch(() => {
        if (active) setDeliveryConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const validateClient = () => {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) {
      errs.name = 'Please enter your name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      errs.message = 'Please include a message of at least 10 characters.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setErrorMsg(data.error || 'Submission failed. Please review your details.');
        return;
      }

      setReceipt({
        id: data.id,
        receivedAt: data.receivedAt,
        deliveryStatus:
          data.deliveryStatus === 'delivered' ? 'delivered' : 'unconfigured_fallback',
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setMessage('');
      setFieldErrors({});
      setCopied(false);
    } catch {
      setErrorMsg('Network error submitting inquiry. You can send directly via email below.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildMailtoHref = (r: SubmitReceipt) => {
    const subject = encodeURIComponent(`[Portfolio ${r.topic}] from ${r.name} (${r.id})`);
    const body = encodeURIComponent(
      `Name: ${r.name}\nEmail: ${r.email}\nTopic: ${r.topic}\nReference: ${r.id}\n\n${r.message}`
    );
    return `mailto:${contact.email}?subject=${subject}&body=${body}`;
  };

  const handleCopyReceipt = async (r: SubmitReceipt) => {
    const text = `To: ${contact.email}\nSubject: [Portfolio ${r.topic}] from ${r.name} (${r.id})\n\nName: ${r.name}\nEmail: ${r.email}\nTopic: ${r.topic}\n\n${r.message}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <div className="space-y-8">
      {/* Closing Statement */}
      <div className="border-b border-[#F4F1EA]/10 pb-6 space-y-3">
        <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
          Contact Summit · {fullName}
        </p>
        <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">
          Let&apos;s craft the next interaction.
        </h3>
        <p className="text-[15px] text-[#F4F1EA]/85 max-w-2xl leading-relaxed">
          {contact.closingStatement}
        </p>
        <p className="font-display text-base text-[#8B8F96] pt-1">
          &ldquo;{closingQuote}&rdquo;
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Direct Channels & Destinations */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-3.5">
            <h4 className="text-xs uppercase tracking-[0.14em] text-[#8B8F96] font-semibold">
              Direct Channels
            </h4>

            <a
              href={`mailto:${contact.email}`}
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#12161F] hover:bg-[#191F2B] border border-[#F4F1EA]/8 transition-colors"
            >
              <span className="flex items-center gap-3 text-sm text-[#F4F1EA] min-w-0">
                <Mail className="w-4 h-4 text-[#2F5BEA] shrink-0" />
                <span className="truncate">{contact.email}</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8B8F96] shrink-0" />
            </a>

            <a
              href={`tel:${contact.phone.replace(/\s+/g, '')}`}
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#12161F] hover:bg-[#191F2B] border border-[#F4F1EA]/8 transition-colors"
            >
              <span className="flex items-center gap-3 text-sm text-[#F4F1EA]">
                <Phone className="w-4 h-4 text-[#2F5BEA] shrink-0" />
                <span className="font-mono-num">{contact.phone}</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8B8F96] shrink-0" />
            </a>

            <a
              href={contact.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#2F5BEA]/15 hover:bg-[#2F5BEA]/25 border border-[#2F5BEA]/40 transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-[#F4F1EA]">
                <Linkedin className="w-4 h-4 text-[#2F5BEA] shrink-0" />
                <span>Connect on LinkedIn</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F4F1EA] shrink-0" />
            </a>

            <a
              href={contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#12161F] hover:bg-[#191F2B] border border-[#F4F1EA]/8 transition-colors"
            >
              <span className="flex items-center gap-3 text-sm text-[#F4F1EA]">
                <Github className="w-4 h-4 text-[#2F5BEA] shrink-0" />
                <span>github.com/varun-150</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8B8F96] shrink-0" />
            </a>
          </div>

          <div className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.14em] text-[#8B8F96] font-semibold">
              Live Project Destinations
            </h4>
            <div className="space-y-2">
              {PROJECT_EXHIBITIONS.map((proj) => (
                <a
                  key={proj.id}
                  href={proj.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#12161F] hover:bg-[#191F2B] border border-[#F4F1EA]/8 text-xs text-[#F4F1EA] transition-colors"
                >
                  <span className="font-medium truncate">{proj.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#2F5BEA] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Validated Contact Form */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10">
          {receipt ? (
            <div className="space-y-4" data-testid="contact-receipt">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#2F5BEA] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-display text-xl text-[#F4F1EA]">
                    {receipt.deliveryStatus === 'delivered'
                      ? `Inquiry Delivered (${receipt.id})`
                      : `Inquiry Validated & Drafted (${receipt.id})`}
                  </h4>
                  <p className="text-sm text-[#8B8F96] mt-1 leading-relaxed">
                    {receipt.deliveryStatus === 'delivered' ? (
                      <>
                        Your message from <strong className="text-[#F4F1EA]">{receipt.email}</strong> has been forwarded to {contact.email}. You can also open a copy in your email client below.
                      </>
                    ) : (
                      <>
                        Automated email relay is not configured on this preview server, so no email was sent automatically. Use <strong className="text-[#F4F1EA]">Open in Email Client</strong> or <strong className="text-[#F4F1EA]">Copy Message</strong> below to send directly to {contact.email}.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={buildMailtoHref(receipt)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Open in Email Client</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyReceipt(receipt)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141821] hover:bg-[#1C222E] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2F5BEA]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy Message'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="px-4 py-2.5 rounded-lg bg-[#141821] hover:bg-[#1C222E] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] transition-colors"
                >
                  Send Another Inquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h4 className="font-display text-xl text-[#F4F1EA]">Direct Inquiry</h4>
                <span className="text-xs text-[#8B8F96]">
                  {deliveryConfigured === false
                    ? 'Validates & prepares mailto/copy draft'
                    : 'Internships & Collaborations'}
                </span>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-950/50 border border-red-400/35 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs text-[#8B8F96] mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090A] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] placeholder:text-[#8B8F96]/60 focus:outline-none focus:border-[#2F5BEA]"
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-red-300 mt-1">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs text-[#8B8F96] mb-1.5">
                    Your Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090A] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] placeholder:text-[#8B8F96]/60 focus:outline-none focus:border-[#2F5BEA]"
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-red-300 mt-1">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs text-[#8B8F96] mb-1.5">
                  Opportunity Type
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090A] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#2F5BEA]"
                >
                  <option value="Internship Opportunity">Internship Opportunity</option>
                  <option value="Frontend / UI Collaboration">Frontend / UI Collaboration</option>
                  <option value="Open-Source Collaboration">Open-Source Collaboration</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs text-[#8B8F96] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about the internship, project, or collaboration..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090A] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] placeholder:text-[#8B8F96]/60 focus:outline-none focus:border-[#2F5BEA] resize-y"
                />
                {fieldErrors.message && (
                  <p className="text-xs text-red-300 mt-1">{fieldErrors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] disabled:opacity-60 text-[#F4F1EA] text-sm font-medium transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
