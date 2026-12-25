import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Mail,
  MessageCircle,
  Minus,
  Plus,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import introWeb3Img from '../../assets/images/web3_intro_ai_1798093668534.jpg';
import extBlockchainImg from '../../assets/images/web3_ext_blockchain_1798093666207.jpg';
import extDappsImg from '../../assets/images/web3_ext_dapps_1798093669562.jpg';
import extBotImg from '../../assets/images/web3_ext_trading_bot_1798093669519.jpg';
import extTokenImg from '../../assets/images/web3_ext_tokenization_1798093669875.jpg';
import {
  WEB3_BUDGET_OPTIONS,
  WEB3_CORE_SERVICES,
  WEB3_COUNTERS,
  WEB3_EXTENDED_OFFERINGS,
  WEB3_EXTENDED_SECTION,
  WEB3_FAQS,
  WEB3_FIRM_HEADER,
  WEB3_FIRM_HIGHLIGHTS,
  WEB3_HERO,
  WEB3_INTRO,
  WEB3_MID_BANNER,
  WEB3_PILLARS,
  WEB3_REFERRAL_OPTIONS,
  WEB3_WHAT_WE_SERVE_HEADER,
  WEB3_WHEN_SECTION,
  WEB3_WORK_ITEMS,
  validateWeb3BriefForm,
  type Web3BriefFormState,
  type Web3ExtendedIconKind,
} from '../animated-pro-view/web3PageData';
import {
  Web3CounterIcon,
  Web3FirmCircleIcon,
  Web3NftMosaicArtwork,
  Web3PillarIcon,
  Web3ServeTopBadge,
  Web3WalletGrowthArtwork,
  Web3WorkMockupScreen,
} from '../animated-pro-view/Web3CustomArtworks';
import { Web3AnimatedCounter } from '../animated-pro-view/Web3ScrollParallax';
import { PageWorldEngine3D } from './PageWorldEngine3D';
import {
  WEB3_DIMENSION_DESKTOP_FRAMES,
  WEB3_DIMENSION_MOBILE_FRAMES,
  buildWeb3Dimension,
} from './buildWeb3Dimension';

interface Web3DimensionPageProps {
  onOpenEnquiry?: (topic?: string) => void;
  external3DStageActive?: boolean;
}

const EXTENDED_PHOTOS: Partial<Record<Web3ExtendedIconKind, string>> = {
  blockchain: extBlockchainImg,
  dapps: extDappsImg,
  'trading-bot': extBotImg,
  tokenization: extTokenImg,
};

const WEB3_ZONES = [
  { id: 'genesis', label: 'Genesis Globe', accent: '#FFDE1A', start: 0.0 },
  { id: 'chain-offerings', label: 'Blockchain Spine', accent: '#22D3EE', start: 0.2 },
  { id: 'smart-contracts', label: 'Smart Contracts', accent: '#A855F7', start: 0.45 },
  { id: 'citadel-work', label: 'Asset Citadel', accent: '#10B981', start: 0.72 },
  { id: 'web3-consultation', label: 'Build Together', accent: '#FFDE1A', start: 0.88 },
] as const;

export function Web3DimensionPage({
  onOpenEnquiry,
  external3DStageActive = false,
}: Web3DimensionPageProps) {
  const { config, reducedMotion, navigate } = useSite();
  const scrollProgressRef = useRef(0);
  const [activeZone, setActiveZone] = useState<string>('genesis');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [openFaqId, setOpenFaqId] = useState<string>(WEB3_FAQS[0].id);

  const [form, setForm] = useState<Web3BriefFormState>({
    name: '',
    email: '',
    phone: '',
    messenger: '',
    idea: '',
    budget: WEB3_BUDGET_OPTIONS[0],
    referral: WEB3_REFERRAL_OPTIONS[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;

      let chosen: string = WEB3_ZONES[0].id;
      for (let i = WEB3_ZONES.length - 1; i >= 0; i--) {
        if (p >= WEB3_ZONES[i].start) {
          chosen = WEB3_ZONES[i].id;
          break;
        }
      }
      setActiveZone((prev) => (prev === chosen ? prev : chosen));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h') setHudCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flyToZone = useCallback(
    (id: string) => {
      const el = document.getElementById(id === 'web3-consultation' ? 'web3-consultation' : `web3-zone-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reducedMotion],
  );

  const triggerEnquiry = (topic?: string) => {
    if (onOpenEnquiry) {
      onOpenEnquiry(topic);
      return;
    }
    const target = document.getElementById('web3-consultation');
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    } else {
      navigate('/contact');
    }
  };

  const handleBriefSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const err = validateWeb3BriefForm(form);
    if (err) {
      setFormError(err);
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim().slice(0, 100),
          email: form.email.trim().slice(0, 160),
          subject: `Web 3.0 Inquiry (${form.budget})`,
          message: [
            `Phone: ${form.phone.trim()}`,
            `WhatsApp / Telegram: ${form.messenger.trim()}`,
            `Budget: ${form.budget}`,
            `Referral: ${form.referral}`,
            '',
            form.idea.trim(),
          ]
            .join('\n')
            .slice(0, 3000),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setFormError(data.error || 'Unable to submit brief right now. Please retry.');
        return;
      }
      setSubmitted(true);
      setForm({
        name: '',
        email: '',
        phone: '',
        messenger: '',
        idea: '',
        budget: WEB3_BUDGET_OPTIONS[0],
        referral: WEB3_REFERRAL_OPTIONS[0],
      });
    } catch {
      setFormError('Network error while sending request. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const supportEmail = config.contact.supportEmail || 'support@tradewithrose.com';

  return (
    <div
      data-testid="web3-dimension-page"
      className={`relative min-h-screen w-full ${external3DStageActive ? 'bg-transparent' : 'bg-[#05060F]'} text-white`}
    >
      {/* Full-Viewport Sticky 3D Web3 Architecture Canvas (suppressed when website-wide stage is active) */}
      {!external3DStageActive && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden">
          {webglLost ? (
            <div className="flex h-full w-full items-center justify-center bg-[#05060F] p-6">
              <p className="text-sm text-slate-300">
                Rose Web3 Dimension 3D canvas paused — all Web 3.0 content and forms remain active below.
              </p>
            </div>
          ) : (
            <PageWorldEngine3D
              worldKey="web3-dimension"
              accentHex="#22D3EE"
              desktopKeyframes={WEB3_DIMENSION_DESKTOP_FRAMES}
              mobileKeyframes={WEB3_DIMENSION_MOBILE_FRAMES}
              buildWorld={buildWeb3Dimension}
              scrollProgressRef={scrollProgressRef}
              reducedMotion={reducedMotion}
              onContextLost={() => setWebglLost(true)}
            />
          )}
        </div>
      )}

      {/* Scroll-Synchronized Web3 Content Layer (Zero backdrop-blur over WebGL) */}
      <div
        className={`relative z-10 transition-opacity duration-300 ${
          zenMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* ZONE 1: GENESIS HERO */}
        <section
          id="web3-zone-genesis"
          className="min-h-[92vh] flex items-end lg:items-center py-12 sm:py-20 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 rounded-2xl border border-[#FFDE1A]/40 bg-[#080B17]/92 p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
                Rose Web3 Dimension · {WEB3_HERO.eyebrow}
              </p>
              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]"
              >
                {WEB3_HERO.headline}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                {WEB3_HERO.subtitle}
              </p>
              <p className="text-xs text-slate-400 border-t border-white/10 pt-3">
                3D decentralized networks and blockchain structures shown here are architectural
                visualizations only — no live wallet balances or fabricated transactions.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => flyToZone('web3-consultation')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#FFDE1A] px-7 py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black transition hover:brightness-105 cursor-pointer whitespace-nowrap"
                >
                  {WEB3_HERO.ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => flyToZone('chain-offerings')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-cyan-400/45 bg-black/75 px-5 py-2.5 text-xs sm:text-sm font-bold text-cyan-200 hover:border-cyan-300 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Explore Architecture
                </button>
              </div>
            </motion.div>
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* ZONE 2: INTRO + EXTENDED WEB3 OFFERINGS */}
        <section
          id="web3-zone-chain-offerings"
          className="py-14 sm:py-24 px-4 sm:px-8 lg:px-12 space-y-16"
        >
          <div className="mx-auto w-full max-w-6xl rounded-2xl border border-cyan-400/30 bg-[#080B17]/92 p-6 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6 overflow-hidden rounded-xl border border-white/15 bg-black">
                <img
                  src={introWeb3Img}
                  alt="Web 3.0 decentralized AI architecture desk"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 space-y-4">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Decentralized Architecture
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                  {WEB3_INTRO.heading}
                </h2>
                <p className="text-sm sm:text-[15px] leading-[1.8] text-slate-300">
                  {WEB3_INTRO.description}
                </p>
                <button
                  type="button"
                  onClick={() => triggerEnquiry('Web 3.0 Consultation')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#FFDE1A] px-7 py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black cursor-pointer"
                >
                  {WEB3_INTRO.ctaLabel}
                </button>
              </div>
            </div>
          </div>

          {/* 6 Extended Service Offerings */}
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <div className="mx-auto max-w-2xl rounded-xl border border-white/12 bg-[#080B17]/90 p-5 text-center space-y-2">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                {WEB3_EXTENDED_SECTION.heading}
              </h2>
              <p className="text-sm text-slate-300">{WEB3_EXTENDED_SECTION.subtitle}</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {WEB3_EXTENDED_OFFERINGS.map((card) => {
                const photo = EXTENDED_PHOTOS[card.id];
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => triggerEnquiry(card.enquiryTopic)}
                    className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0A0E1C] text-left transition hover:-translate-y-1.5 hover:border-[#FFDE1A]/70 cursor-pointer"
                  >
                    {photo ? (
                      <img
                        src={photo}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : card.id === 'nfts' ? (
                      <Web3NftMosaicArtwork />
                    ) : (
                      <Web3WalletGrowthArtwork />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05070E]/85 via-transparent to-[#05070E]/75" />
                    <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-white group-hover:text-[#FFDE1A]">
                        {card.title}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 text-white/70 group-hover:text-[#FFDE1A]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ZONE 3: SMART CONTRACTS, PILLARS & CORE SERVICES */}
        <section
          id="web3-zone-smart-contracts"
          className="py-14 sm:py-24 px-4 sm:px-8 lg:px-12 space-y-16"
        >
          {/* Pillars */}
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <div className="mx-auto max-w-3xl rounded-xl border border-purple-400/30 bg-[#09081A]/92 p-5 text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-300">
                Smart Contract Execution Chamber
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                {WEB3_WHEN_SECTION.heading}
              </h2>
              <p className="text-sm text-slate-300">{WEB3_WHEN_SECTION.subtitle}</p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {WEB3_PILLARS.map((pillar) => (
                <article
                  key={pillar.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-5 rounded-2xl border border-purple-400/25 bg-[#09081A]/92 p-6"
                >
                  <div className="mx-auto sm:mx-0 shrink-0">
                    <Web3PillarIcon kind={pillar.id} />
                  </div>
                  <div className="space-y-2 text-center sm:text-left">
                    <h3 className="font-display text-xl font-bold text-white">{pillar.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-300">{pillar.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Mid Banner */}
          <div className="mx-auto w-full max-w-4xl rounded-2xl border border-[#FFDE1A]/40 bg-[#0A0C18]/92 p-7 sm:p-10 text-center space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
              {WEB3_MID_BANNER.eyebrow}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
              {WEB3_MID_BANNER.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-300">{WEB3_MID_BANNER.subtitle}</p>
            <button
              type="button"
              onClick={() => triggerEnquiry('Web 3.0 Project Discussion')}
              className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#FFDE1A] px-7 py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black cursor-pointer"
            >
              {WEB3_MID_BANNER.ctaLabel}
            </button>
          </div>

          {/* Core Services (Expandable) */}
          <div className="mx-auto w-full max-w-6xl space-y-12">
            <div className="mx-auto max-w-3xl rounded-xl border border-white/12 bg-[#080B17]/92 p-5 text-center space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
                {WEB3_WHAT_WE_SERVE_HEADER.eyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                {WEB3_WHAT_WE_SERVE_HEADER.heading}
              </h2>
              <p className="text-sm text-slate-300">{WEB3_WHAT_WE_SERVE_HEADER.subtitle}</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WEB3_CORE_SERVICES.map((svc) => {
                const isOpen = Boolean(expandedCards[svc.id]);
                return (
                  <article
                    key={svc.id}
                    className="rounded-2xl border border-white/15 bg-[#090C18]/92 p-6 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-center">
                        <Web3ServeTopBadge kind={svc.id} />
                      </div>
                      <h3 className="font-display text-xl font-bold text-white text-center">
                        {svc.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-300">{svc.summary}</p>
                      <AnimatePresence initial={false}>
                        {svc.expandedText && isOpen && (
                          <motion.p
                            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                            className="overflow-hidden text-sm leading-relaxed text-slate-200"
                          >
                            {svc.expandedText}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="text-center pt-2">
                      {svc.expandedText ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCards((prev) => ({ ...prev, [svc.id]: !prev[svc.id] }))
                          }
                          className="text-sm font-semibold text-[#FFDE1A] hover:underline cursor-pointer"
                        >
                          {isOpen ? 'Read less -' : 'Read more +'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => triggerEnquiry(svc.enquiryTopic)}
                          className="text-sm font-semibold text-[#FFDE1A] hover:underline cursor-pointer"
                        >
                          Request Details →
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ZONE 4: COUNTERS, HIGHLIGHTS, WORK & FAQS */}
        <section
          id="web3-zone-citadel-work"
          className="py-14 sm:py-24 px-4 sm:px-8 lg:px-12 space-y-16"
        >
          {/* 4-Column Counter Bar */}
          <div className="mx-auto w-full max-w-6xl rounded-2xl border border-emerald-400/30 bg-[#071112]/92 p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {WEB3_COUNTERS.map((stat) => (
                <div key={stat.id} className="flex items-center gap-3">
                  <div className="shrink-0">
                    <Web3CounterIcon kind={stat.id} />
                  </div>
                  <div>
                    <div className="font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                      <Web3AnimatedCounter value={stat.value} reducedMotion={reducedMotion} />
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Firm Highlights */}
          <div className="mx-auto w-full max-w-6xl rounded-2xl border border-white/12 bg-[#080B17]/92 p-6 sm:p-10 space-y-8">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                {WEB3_FIRM_HEADER.heading}
              </h2>
              <p className="text-sm text-slate-300">{WEB3_FIRM_HEADER.subtitle}</p>
            </div>
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {WEB3_FIRM_HIGHLIGHTS.map((item) => (
                <div key={item.id} className="flex flex-col items-center text-center space-y-3">
                  <div className="flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-full border border-[#FFDE1A]/25 bg-[#12131F]">
                    <Web3FirmCircleIcon kind={item.id} />
                  </div>
                  <h3 className="font-display text-sm sm:text-lg font-bold text-[#FFDE1A]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400">{item.subtitle}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Our Work Showcase */}
          <div className="mx-auto w-full max-w-6xl space-y-6">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-center text-white">
              Our Work
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              {WEB3_WORK_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => triggerEnquiry(item.enquiryTopic)}
                  className="w-full text-left cursor-pointer rounded-xl transition hover:-translate-y-1.5"
                >
                  <Web3WorkMockupScreen item={item} />
                </button>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="mx-auto w-full max-w-6xl rounded-2xl border border-white/14 bg-[#080B17]/92 p-6 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm text-slate-300">
                  Have a question that is not answered? You can contact us directly.
                </p>
                <button
                  type="button"
                  onClick={() => triggerEnquiry('Web 3.0 FAQ Consultation')}
                  className="inline-flex min-h-[42px] items-center rounded-lg border border-white/20 bg-black/75 px-5 py-2 text-xs font-semibold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer"
                >
                  Contact Us
                </button>
              </div>

              <div className="lg:col-span-8 divide-y divide-white/12">
                {WEB3_FAQS.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <span className="font-display text-base sm:text-lg font-bold text-white">
                          {faq.question}
                        </span>
                        {isOpen ? (
                          <Minus className="h-5 w-5 shrink-0 text-[#FFDE1A]" />
                        ) : (
                          <Plus className="h-5 w-5 shrink-0 text-slate-400" />
                        )}
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                            className="overflow-hidden mt-3 space-y-2 text-sm leading-relaxed text-slate-300"
                          >
                            <p>{faq.intro}</p>
                            {faq.bullets && (
                              <ul className="list-disc pl-5 space-y-1">
                                {faq.bullets.map((b) => (
                                  <li key={b}>{b}</li>
                                ))}
                              </ul>
                            )}
                            {faq.closing && <p className="text-slate-200">{faq.closing}</p>}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ZONE 5: CONSULTATION BRIEF FORM */}
        <section id="web3-consultation" className="py-14 pb-28 px-4 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-center text-white">
              Let’s Build Something Great Together
            </h2>

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 rounded-2xl border border-white/15 bg-[#090C18]/95 p-6 sm:p-8">
                {submitted ? (
                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/50 p-6 space-y-4">
                    <div className="flex items-center gap-2 text-lg font-bold text-emerald-300">
                      <CheckCircle2 className="h-5 w-5" />
                      <span>Project Brief Received</span>
                    </div>
                    <p className="text-sm text-slate-200">
                      Thank you! Our {config.brandName} Web 3.0 team has logged your project request
                      and will follow up via email or WhatsApp/Telegram shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="rounded-lg bg-[#FFDE1A] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black cursor-pointer"
                    >
                      Send Another Brief
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBriefSubmit} className="space-y-5">
                    {formError && (
                      <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-200">
                        {formError}
                      </div>
                    )}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">Name *</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="Your name"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">Email *</label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                          placeholder="you@example.com"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">Phone *</label>
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                          placeholder="+971 50 000 0000"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">
                          WhatsApp / Telegram *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.messenger}
                          onChange={(e) => setForm((f) => ({ ...f, messenger: e.target.value }))}
                          placeholder="@username or WhatsApp"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300">
                        Describe Your Idea *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={form.idea}
                        onChange={(e) => setForm((f) => ({ ...f, idea: e.target.value }))}
                        placeholder="How can we help you?"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">
                          What is your budget?
                        </label>
                        <select
                          value={form.budget}
                          onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0F1322] px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        >
                          {WEB3_BUDGET_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300">
                          How did you hear about us?
                        </label>
                        <select
                          value={form.referral}
                          onChange={(e) => setForm((f) => ({ ...f, referral: e.target.value }))}
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0F1322] px-3.5 py-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                        >
                          {WEB3_REFERRAL_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#FFDE1A] px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-black hover:brightness-105 disabled:opacity-50 cursor-pointer"
                    >
                      <span>{submitting ? 'Submitting…' : 'Submit Brief'}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-[#FFDE1A] p-7 text-black space-y-5">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em]">
                      {config.brandName} · Web 3.0 Desk
                    </p>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-black/85">
                      {config.contact.regionLabel || 'International Digital Operations'} — Full
                      smart-contract architecture, dApps, NFT launchpads, and algorithmic crypto
                      infrastructure.
                    </p>
                  </div>
                  <div className="h-px w-full bg-black/20" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em]">Response SLA</p>
                    <p className="mt-1 text-sm font-semibold text-black/90">
                      {config.contact.responseTime || 'Typically responds within 24 business hours'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => triggerEnquiry('Direct WhatsApp / Telegram Web3 Request')}
                  className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-[#090C18]/95 p-5 text-left hover:border-[#FFDE1A]/60 cursor-pointer"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <span className="font-display text-base font-bold text-white">
                    {config.whatsappSupport?.enabled && config.whatsappSupport?.phoneNumber
                      ? config.whatsappSupport.phoneNumber
                      : 'Request Consultation Drawer'}
                  </span>
                </button>

                <a
                  href={`mailto:${supportEmail}`}
                  className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-[#090C18]/95 p-5 text-left hover:border-[#FFDE1A]/60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFDE1A]/15 text-[#FFDE1A]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <span className="font-display text-base font-bold text-white break-all">
                    {supportEmail}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Bottom Web3 Zone Navigator */}
      <div className="fixed bottom-4 left-1/2 z-[180] -translate-x-1/2 max-w-[94vw] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
          >
            {hudCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{hudCollapsed ? 'Show Zones' : 'Hide Zones'}</span>
          </button>
          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
          >
            {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{zenMode ? 'Show Panels' : '3D View'}</span>
          </button>
        </div>

        {!hudCollapsed && (
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-cyan-400/35 bg-[#050811]/95 px-2 py-1.5 shadow-2xl">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-bold text-cyan-300 whitespace-nowrap">
              <Compass className="h-3.5 w-3.5" />
              <span>Web3 Dimension</span>
            </span>
            {WEB3_ZONES.map((z) => {
              const active = activeZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => flyToZone(z.id)}
                  className="rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  style={
                    active
                      ? { backgroundColor: z.accent, color: '#000000' }
                      : { color: '#CBD5E1' }
                  }
                >
                  {z.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
