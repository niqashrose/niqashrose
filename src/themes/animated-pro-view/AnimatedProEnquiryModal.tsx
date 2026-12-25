import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Send, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

interface AnimatedProEnquiryModalProps {
  open: boolean;
  initialTopic?: string;
  onClose: () => void;
}

export function AnimatedProEnquiryModal({
  open,
  initialTopic = '',
  onClose,
}: AnimatedProEnquiryModalProps) {
  const { config } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(initialTopic || 'Consultation & Ecosystem Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prevOpen, setPrevOpen] = useState(open);
  const [prevTopic, setPrevTopic] = useState(initialTopic);

  if (open !== prevOpen || initialTopic !== prevTopic) {
    setPrevOpen(open);
    setPrevTopic(initialTopic);
    if (open) {
      setSubject(initialTopic || 'Consultation & Ecosystem Inquiry');
      setSubmitted(false);
      setError(null);
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please share a brief message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim().slice(0, 100),
          email: email.trim().slice(0, 160),
          subject: (subject.trim() || 'Animated Pro Inquiry').slice(0, 160),
          message: message.trim().slice(0, 3000),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setError(data.error || 'Unable to send inquiry right now. Please try again.');
        return;
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Unable to reach server. Please check your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[280] flex items-center justify-end bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Request a Consultation"
        >
          <div className="absolute inset-0" onClick={onClose} />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[#FFDE1A]/30 bg-[#0A0A10] p-6 sm:p-8 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
                  {config.brandName}
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
                  Request a Consultation
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Send your inquiry directly to our verified team inbox.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close enquiry drawer"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:border-[#FFDE1A] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex-1">
              {submitted ? (
                <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-6 space-y-4">
                  <div className="flex items-center gap-2 text-lg font-bold text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Inquiry Sent Successfully</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    Your inquiry has been stored in our official {config.brandName} inbox. Our team
                    will respond via email shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      onClose();
                    }}
                    className="rounded-xl bg-[#FFDE1A] px-5 py-2.5 text-sm font-bold text-black cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#12121A] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#12121A] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Topic / Service
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#12121A] px-4 py-3 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Message
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your trading goals, app onboarding, or partnership inquiry..."
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#12121A] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FFDE1A] px-6 py-3 text-sm font-extrabold text-black hover:brightness-105 disabled:opacity-50 transition cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    <span>{submitting ? 'Submitting…' : 'Submit Inquiry'}</span>
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
