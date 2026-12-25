import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function ContactPage() {
  const { config } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (subject.trim().length < 2) {
      setError('Please enter a subject.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please enter a message of at least 5 characters.');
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
          subject: subject.trim().slice(0, 160),
          message: message.trim().slice(0, 3000),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setError(data.error || 'Unable to submit message right now. Please try again or reach out via email.');
        return;
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Unable to submit message right now. Please try again or reach out via email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full px-3 py-5 sm:px-6 lg:px-8 sm:py-16">
      <div className="grid gap-5 sm:gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4 sm:space-y-6">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-widest text-cyan-300 uppercase">
              Contact & Partnerships
            </p>
            <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold text-white sm:text-5xl">
              Reach the {config.brandName} Team
            </h1>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
              Questions about the Signals App, Trading Bot, Academy curriculum, or international partnerships? Send an inquiry directly to our team.
            </p>
          </div>

          <div className="space-y-3 sm:space-y-4 rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-4 sm:p-6 text-sm sm:text-base">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-cyan-300 mt-1 shrink-0" />
              <div className="min-w-0">
                <div className="font-medium text-white">Support</div>
                <div className="text-slate-400 break-all">{config.contact.supportEmail}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-cyan-300 mt-1 shrink-0" />
              <div className="min-w-0">
                <div className="font-medium text-white">Partnerships</div>
                <div className="text-slate-400 break-all">{config.contact.businessEmail}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-cyan-300 mt-1 shrink-0" />
              <div className="min-w-0">
                <div className="font-medium text-white">Operations</div>
                <div className="text-slate-400 break-words">
                  {config.contact.regionLabel} · {config.contact.responseTime}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="rounded-xl sm:rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:p-8 space-y-3">
              <div className="flex items-center gap-2 text-lg text-emerald-300 font-semibold">
                <CheckCircle2 className="h-5 w-5" />
                <span>Inquiry Received</span>
              </div>
              <p className="text-base text-slate-200 leading-relaxed">
                Thank you for contacting {config.brandName}. Your message has been stored securely for our team to review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-4 sm:p-8 space-y-3.5 sm:space-y-4"
            >
              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="block text-sm font-medium text-slate-300">
                    Your Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-sm font-medium text-slate-300">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-subject" className="block text-sm font-medium text-slate-300">
                  Subject
                </label>
                <input
                  id="c-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-sm font-medium text-slate-300">
                  Message
                </label>
                <textarea
                  id="c-msg"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Sending...' : 'Submit Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
