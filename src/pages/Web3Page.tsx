import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Mail, MessageCircle, Minus, Plus } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import heroWeb3Img from '../assets/images/hero_web3_network_1798093666666.jpg';
import introWeb3Img from '../assets/images/web3_intro_ai_1798093668534.jpg';
import extBlockchainImg from '../assets/images/web3_ext_blockchain_1798093666207.jpg';
import extDappsImg from '../assets/images/web3_ext_dapps_1798093669562.jpg';
import extBotImg from '../assets/images/web3_ext_trading_bot_1798093669519.jpg';
import extTokenImg from '../assets/images/web3_ext_tokenization_1798093669875.jpg';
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
} from '../themes/animated-pro-view/web3PageData';
import {
  Web3CounterIcon,
  Web3FirmCircleIcon,
  Web3NftMosaicArtwork,
  Web3PillarIcon,
  Web3ServeTopBadge,
  Web3WalletGrowthArtwork,
  Web3WorkMockupScreen,
} from '../themes/animated-pro-view/Web3CustomArtworks';
import { Web3Hero3DCanvas } from '../themes/animated-pro-view/Web3Hero3DCanvas';
import {
  ScrollFloatPicture,
  Web3AnimatedCounter,
  Web3FloatingCrystal,
  Web3Reveal,
} from '../themes/animated-pro-view/Web3ScrollParallax';

interface Web3PageProps {
  onOpenEnquiry?: (topic?: string) => void;
}

const EXTENDED_PHOTOS: Partial<Record<Web3ExtendedIconKind, string>> = {
  blockchain: extBlockchainImg,
  dapps: extDappsImg,
  'trading-bot': extBotImg,
  tokenization: extTokenImg,
};

export function Web3Page({ onOpenEnquiry }: Web3PageProps) {
  const { config, reducedMotion, navigate } = useSite();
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

  const scrollToForm = () => {
    const target = document.getElementById('web3-consultation');
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    } else {
      triggerEnquiry('Web 3.0 Development');
    }
  };

  const toggleServiceExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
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
      data-testid="web3-showcase-page"
      className="web3-workspace-page min-h-screen w-full bg-transparent text-white overflow-x-clip"
    >
      {/* 1. HERO SECTION — PICTURE-MATCHED 3D ANIMATED GLOBE + RAINBOW FLUID PASS-THROUGH */}
      <section className="relative w-full min-h-[62vh] sm:min-h-[82vh] flex items-center overflow-hidden bg-transparent py-12 sm:py-28">
        <div className="pointer-events-none absolute inset-0">
          <img
            src={heroWeb3Img}
            alt="Web 3.0 decentralized golden network globe"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-55 sm:opacity-60 mix-blend-screen"
          />
          <Web3Hero3DCanvas reducedMotion={reducedMotion} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E1F22]/78 via-[#1E1F22]/52 to-[#1E1F22]/88 sm:inset-0 sm:bg-none" />
          <div className="hidden sm:block absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#1E1F22]/88 via-[#1E1F22]/42 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1E1F22]/82 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <div className="max-w-xl space-y-3.5 sm:space-y-5">
            <Web3Reveal delay={0.08} reducedMotion={reducedMotion}>
              <p className="text-xs sm:text-base font-bold tracking-wide text-[#FFDE1A]">
                {WEB3_HERO.eyebrow}
              </p>
            </Web3Reveal>
            <Web3Reveal delay={0.16} reducedMotion={reducedMotion}>
              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight text-white leading-[1.06]"
              >
                {WEB3_HERO.headline}
              </h1>
            </Web3Reveal>
            <Web3Reveal delay={0.28} reducedMotion={reducedMotion}>
              <p className="text-[13.5px] sm:text-base leading-relaxed text-slate-200 max-w-lg">
                {WEB3_HERO.subtitle}
              </p>
            </Web3Reveal>
            <Web3Reveal delay={0.38} reducedMotion={reducedMotion} className="pt-1 sm:pt-2">
              <button
                type="button"
                onClick={scrollToForm}
                className="inline-flex min-h-[44px] sm:min-h-[48px] items-center justify-center rounded-full bg-[#FFDE1A] px-6 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_28px_-4px_rgba(255,222,26,0.55)] transition hover:brightness-105 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {WEB3_HERO.ctaLabel}
              </button>
            </Web3Reveal>
          </div>
        </div>
      </section>

      {/* 2. SPLIT INTRO SECTION */}
      <section className="relative w-full py-10 sm:py-24 border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <div className="grid items-center gap-6 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <ScrollFloatPicture
              reducedMotion={reducedMotion}
              parallaxRange={42}
              floatAmplitude={8}
              floatDuration={4.8}
              className="lg:col-span-6"
            >
              <Web3Reveal delay={0.1} reducedMotion={reducedMotion}>
                <div className="group overflow-hidden rounded-2xl border border-white/15 bg-[#24252A]/90 shadow-[0_24px_60px_-20px_rgba(255,222,26,0.22)]">
                  <img
                    src={introWeb3Img}
                    alt="Web 3.0 decentralized AI architecture desk"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
              </Web3Reveal>
            </ScrollFloatPicture>

            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              <Web3Reveal delay={0.12} reducedMotion={reducedMotion}>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.16]"
                >
                  {WEB3_INTRO.heading}
                </h2>
              </Web3Reveal>
              <Web3Reveal delay={0.22} reducedMotion={reducedMotion}>
                <p className="text-sm sm:text-[15px] leading-[1.8] text-slate-300">
                  {WEB3_INTRO.description}
                </p>
              </Web3Reveal>
              <Web3Reveal delay={0.32} reducedMotion={reducedMotion} className="pt-2">
                <button
                  type="button"
                  onClick={() => triggerEnquiry('Web 3.0 Consultation')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#FFDE1A] px-7 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black transition hover:brightness-105 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {WEB3_INTRO.ctaLabel}
                </button>
              </Web3Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXTENDED SERVICE OFFERINGS (6-CARD SHOWCASE) */}
      <section className="relative w-full py-10 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion} className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3 mb-7 sm:mb-12">
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white"
            >
              {WEB3_EXTENDED_SECTION.heading}
            </h2>
            <p className="text-[13px] sm:text-base text-slate-300">
              {WEB3_EXTENDED_SECTION.subtitle}
            </p>
          </Web3Reveal>

          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {WEB3_EXTENDED_OFFERINGS.map((card, idx) => {
              const photo = EXTENDED_PHOTOS[card.id];
              return (
                <ScrollFloatPicture
                  key={card.id}
                  reducedMotion={reducedMotion}
                  parallaxRange={idx % 3 === 1 ? 26 : 16}
                  floatAmplitude={4}
                  floatDuration={5 + (idx % 3) * 0.5}
                  floatDelay={idx * 0.25}
                >
                  <Web3Reveal delay={0.08 + idx * 0.08} reducedMotion={reducedMotion}>
                    <button
                      type="button"
                      onClick={() => triggerEnquiry(card.enquiryTopic)}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#24252A]/90 text-left transition-all duration-500 ease-in-out hover:-translate-y-4 hover:border-[#FFDE1A]/70 hover:shadow-[0_24px_48px_-18px_rgba(255,222,26,0.28)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A]"
                    >
                    {photo ? (
                      <img
                        src={photo}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : card.id === 'nfts' ? (
                      <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]">
                        <Web3NftMosaicArtwork />
                      </div>
                    ) : (
                      <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]">
                        <Web3WalletGrowthArtwork />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1E1F22]/82 via-[#1E1F22]/15 to-[#1E1F22]/68" />
                    <div className="absolute inset-x-0 top-0 p-4 sm:p-5 flex items-center justify-between gap-3">
                      <h3 className="font-display text-base sm:text-xl font-bold text-white group-hover:text-[#FFDE1A] transition-colors">
                        {card.title}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 group-hover:text-[#FFDE1A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                  </button>
                  </Web3Reveal>
                </ScrollFloatPicture>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. WHEN YOU NEED WEB 3.0 SERVICES (2x2 3D ICON CARDS) */}
      <section className="relative w-full py-10 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion} className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3 mb-8 sm:mb-14">
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white"
            >
              {WEB3_WHEN_SECTION.heading}
            </h2>
            <p className="text-[13px] sm:text-base leading-relaxed text-slate-300">
              {WEB3_WHEN_SECTION.subtitle}
            </p>
          </Web3Reveal>

          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            {WEB3_PILLARS.map((pillar, idx) => (
              <Web3Reveal key={pillar.id} delay={0.08 + idx * 0.1} reducedMotion={reducedMotion}>
                <article className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 rounded-2xl border border-white/15 bg-[#25262B]/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md p-5 sm:p-8 transition-all duration-300 hover:border-[#FFDE1A]/45 hover:-translate-y-1 hover:shadow-[0_20px_44px_-20px_rgba(255,222,26,0.22)]">
                  <ScrollFloatPicture
                    reducedMotion={reducedMotion}
                    parallaxRange={18}
                    floatAmplitude={6}
                    floatDuration={4.4}
                    floatDelay={idx * 0.35}
                    className="mx-auto sm:mx-0 transition-transform duration-300 group-hover:scale-105"
                  >
                    <Web3PillarIcon kind={pillar.id} />
                  </ScrollFloatPicture>
                  <div className="space-y-2 sm:space-y-2.5 text-center sm:text-left">
                    <h3 className="font-display text-lg sm:text-2xl font-bold text-white group-hover:text-[#FFDE1A] transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="text-[13px] sm:text-sm leading-relaxed text-slate-300">{pillar.description}</p>
                  </div>
                </article>
              </Web3Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. MID CONVERSION BANNER */}
      <section className="relative w-full overflow-hidden border-y border-white/15 bg-gradient-to-b from-[#25262B]/85 via-[#202126]/68 to-transparent py-10 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#FFDE1A]/10 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-8 text-center space-y-3.5 sm:space-y-4">
          <Web3Reveal delay={0.08} reducedMotion={reducedMotion}>
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
              {WEB3_MID_BANNER.eyebrow}
            </p>
          </Web3Reveal>
          <Web3Reveal delay={0.16} reducedMotion={reducedMotion}>
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white"
            >
              {WEB3_MID_BANNER.heading}
            </h2>
          </Web3Reveal>
          <Web3Reveal delay={0.24} reducedMotion={reducedMotion}>
            <p className="text-[13px] sm:text-base text-slate-300">{WEB3_MID_BANNER.subtitle}</p>
          </Web3Reveal>
          <Web3Reveal delay={0.32} reducedMotion={reducedMotion} className="pt-2 sm:pt-3">
            <button
              type="button"
              onClick={() => triggerEnquiry('Web 3.0 Project Discussion')}
              className="inline-flex min-h-[44px] sm:min-h-[48px] items-center justify-center rounded-full bg-[#FFDE1A] px-7 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_-6px_rgba(255,222,26,0.5)] transition hover:brightness-105 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {WEB3_MID_BANNER.ctaLabel}
            </button>
          </Web3Reveal>
        </div>
      </section>

      {/* 6. WHAT WE SERVE? — OUR SERVICES THAT MATTERS! */}
      <section className="relative w-full py-12 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion} className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3 mb-12 sm:mb-16">
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
              {WEB3_WHAT_WE_SERVE_HEADER.eyebrow}
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white"
            >
              {WEB3_WHAT_WE_SERVE_HEADER.heading}
            </h2>
            <p className="text-[13px] sm:text-base text-slate-300">
              {WEB3_WHAT_WE_SERVE_HEADER.subtitle}
            </p>
          </Web3Reveal>

          {/* 3-Top + 2-Centered Grid Matching Reference + Rotating Gold Conic Border on Hover */}
          <div className="grid gap-x-6 gap-y-12 sm:gap-y-14 sm:grid-cols-2 lg:grid-cols-6">
            {WEB3_CORE_SERVICES.map((svc, idx) => {
              const isOpen = Boolean(expandedCards[svc.id]);
              const colClass =
                idx < 3
                  ? 'lg:col-span-2'
                  : idx === 3
                    ? 'lg:col-span-2 lg:col-start-2'
                    : 'lg:col-span-2';
              return (
                <Web3Reveal
                  key={svc.id}
                  delay={0.08 + idx * 0.08}
                  reducedMotion={reducedMotion}
                  className={colClass}
                >
                  <article className="web3-service-card relative h-full rounded-xl bg-[#25262B]/88 backdrop-blur-md px-6 pb-8 pt-12 text-center flex flex-col justify-between">
                    <ScrollFloatPicture
                      reducedMotion={reducedMotion}
                      parallaxRange={14}
                      floatAmplitude={5}
                      floatDuration={4.2}
                      floatDelay={idx * 0.25}
                      className="absolute -top-8 left-1/2 -translate-x-1/2"
                    >
                      <Web3ServeTopBadge kind={svc.id} />
                    </ScrollFloatPicture>
                    <div className="space-y-4">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                        {svc.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-300">{svc.summary}</p>
                      <AnimatePresence initial={false}>
                        {svc.expandedText && isOpen && (
                          <motion.p
                            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                            transition={{ duration: 0.28 }}
                            className="overflow-hidden text-sm leading-relaxed text-slate-300 pt-1"
                          >
                            {svc.expandedText}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="pt-5 flex items-center justify-center gap-4">
                      {svc.expandedText && (
                        <button
                          type="button"
                          onClick={() => toggleServiceExpand(svc.id)}
                          className="text-sm font-semibold text-[#FFDE1A] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {isOpen ? 'Read less -' : 'Read more +'}
                        </button>
                      )}
                      {!svc.expandedText && (
                        <button
                          type="button"
                          onClick={() => triggerEnquiry(svc.enquiryTopic)}
                          className="text-sm font-semibold text-[#FFDE1A] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Request Details →
                        </button>
                      )}
                    </div>
                  </article>
                </Web3Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. 4-COLUMN LIVE COUNTER BAR */}
      <section className="relative w-full border-y border-white/15 bg-[#232428]/88 backdrop-blur-sm py-8 sm:py-14">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
            {WEB3_COUNTERS.map((stat, idx) => (
              <Web3Reveal key={stat.id} delay={0.06 + idx * 0.08} reducedMotion={reducedMotion}>
                <div className="group flex items-center gap-2.5 sm:gap-4">
                  <div className="shrink-0 scale-90 sm:scale-100 transition-transform duration-300 group-hover:scale-110">
                    <Web3CounterIcon kind={stat.id} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xl sm:text-3xl font-extrabold text-white tabular-nums">
                      <Web3AnimatedCounter value={stat.value} reducedMotion={reducedMotion} />
                    </div>
                    <div className="text-[11px] sm:text-sm text-slate-300 leading-snug">{stat.label}</div>
                  </div>
                </div>
              </Web3Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. STAGGERED HIGHLIGHTS — CATCH THE BEST WEB 3.0 DEVELOPMENT FIRM */}
      <section className="relative w-full py-12 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion} className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3 mb-8 sm:mb-14">
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white"
            >
              {WEB3_FIRM_HEADER.heading}
            </h2>
            <p className="text-[13px] sm:text-base text-slate-300">{WEB3_FIRM_HEADER.subtitle}</p>
          </Web3Reveal>

          <div className="grid grid-cols-2 gap-5 sm:gap-8 lg:grid-cols-4 items-start">
            {WEB3_FIRM_HIGHLIGHTS.map((item, idx) => (
              <ScrollFloatPicture
                key={item.id}
                reducedMotion={reducedMotion}
                parallaxRange={idx % 2 === 0 ? 34 : -24}
                floatAmplitude={7}
                floatDuration={5}
                floatDelay={idx * 0.3}
                className={`flex flex-col items-center text-center space-y-3 sm:space-y-4 ${item.offsetClass}`}
              >
                <div
                  className="web3-firm-circle flex h-32 w-32 sm:h-48 sm:w-48 flex-col items-center justify-center rounded-full border border-[#FFDE1A]/15 p-4 sm:p-6 shadow-[0_0_50px_-14px_rgba(255,222,26,0.25)] backdrop-blur-sm"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 45%, rgba(72,60,22,0.52), rgba(34,35,40,0.9) 72%)',
                  }}
                >
                  <Web3FirmCircleIcon kind={item.id} />
                </div>
                <h3 className="font-display text-sm sm:text-xl font-bold text-[#FFDE1A]">
                  {item.title}
                </h3>
                <p className="text-[11.5px] sm:text-sm text-slate-400 max-w-[220px]">{item.subtitle}</p>
              </ScrollFloatPicture>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FREQUENTLY ASKED QUESTIONS */}
      <section className="relative w-full py-10 sm:py-24 border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <div className="grid gap-8 sm:gap-12 lg:grid-cols-12 items-start">
            <Web3Reveal delay={0.1} reducedMotion={reducedMotion} className="lg:col-span-4 space-y-3 sm:space-y-4 lg:sticky lg:top-28">
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight"
              >
                Frequently Asked Questions
              </h2>
              <p className="text-[13px] sm:text-sm text-slate-300 leading-relaxed">
                Have a question that is not answered? You can contact us at
              </p>
              <button
                type="button"
                onClick={() => triggerEnquiry('Web 3.0 FAQ Consultation')}
                className="inline-flex min-h-[42px] sm:min-h-[44px] items-center justify-center rounded border border-white/15 bg-[#26272C] px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer whitespace-nowrap"
              >
                Contact Us
              </button>
            </Web3Reveal>

            <div className="lg:col-span-8 divide-y divide-white/15 border-y border-white/15">
              {WEB3_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="py-4 sm:py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="font-display text-[15px] sm:text-lg font-bold text-white group-hover:text-[#FFDE1A] transition-colors">
                        {faq.question}
                      </span>
                      <span className="shrink-0 text-white/80 group-hover:text-[#FFDE1A]">
                        {isOpen ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3 text-[13px] sm:text-sm leading-relaxed text-slate-300 pr-2 sm:pr-4">
                            <p>{faq.intro}</p>
                            {faq.bullets && (
                              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                                {faq.bullets.map((b) => (
                                  <li key={b}>{b}</li>
                                ))}
                              </ul>
                            )}
                            {faq.closing && <p className="pt-1 text-slate-200">{faq.closing}</p>}
                          </div>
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

      {/* 10. OUR WORK SHOWCASE */}
      <section className="relative w-full py-10 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion}>
            <h2 className="font-display text-2xl sm:text-5xl font-extrabold text-center text-white mb-7 sm:mb-12">
              Our Work
            </h2>
          </Web3Reveal>
          <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
            {WEB3_WORK_ITEMS.map((item, idx) => (
              <ScrollFloatPicture
                key={item.id}
                reducedMotion={reducedMotion}
                parallaxRange={idx === 1 ? 26 : 16}
                floatAmplitude={4}
                floatDuration={5}
                floatDelay={idx * 0.25}
              >
                <Web3Reveal delay={0.08 + idx * 0.1} reducedMotion={reducedMotion}>
                  <button
                    type="button"
                    onClick={() => triggerEnquiry(item.enquiryTopic)}
                    className="group w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A] rounded-xl transition-transform duration-500 hover:-translate-y-3"
                  >
                    <Web3WorkMockupScreen item={item} />
                  </button>
                </Web3Reveal>
              </ScrollFloatPicture>
            ))}
          </div>
        </div>
      </section>

      {/* 11. LET'S BUILD SOMETHING GREAT TOGETHER — CONSULTATION FORM + HIGHLIGHTS CARD */}
      <section
        id="web3-consultation"
        className="relative w-full scroll-mt-20 overflow-hidden py-10 sm:py-24 border-t border-white/10 bg-transparent"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-10%] h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(255,222,26,0.16),rgba(168,85,247,0.08),transparent_70%)] blur-2xl"
        />
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 lg:px-12 relative">
          <Web3Reveal delay={0.1} reducedMotion={reducedMotion}>
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-5xl font-extrabold text-center text-white mb-7 sm:mb-12"
            >
              Let’s Build Something Great Together
            </h2>
          </Web3Reveal>

          <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 items-start">
            {/* Left Lead Brief Form */}
            <div className="lg:col-span-7 relative rounded-2xl border border-white/15 bg-[#24252A]/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md p-4 sm:p-8">
              <div className="hidden lg:block absolute -left-16 -bottom-14 pointer-events-none">
                <ScrollFloatPicture reducedMotion={reducedMotion} parallaxRange={24} floatAmplitude={9}>
                  <Web3FloatingCrystal reducedMotion={reducedMotion} />
                </ScrollFloatPicture>
              </div>
              {submitted ? (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-6 space-y-4">
                  <div className="flex items-center gap-2.5 text-lg font-bold text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Project Brief Received</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    Thank you! Our {config.brandName} Web 3.0 team has logged your project request
                    and will follow up via email or WhatsApp/Telegram shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="rounded-full bg-[#FFDE1A] px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black cursor-pointer"
                  >
                    Send Another Brief
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBriefSubmit} className="space-y-6">
                  {formError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                      {formError}
                    </div>
                  )}

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Your name"
                        className="mt-2 w-full border-b border-white/20 bg-transparent pb-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="mt-2 w-full border-b border-white/20 bg-transparent pb-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder="+971 50 000 0000"
                        className="mt-2 w-full border-b border-white/20 bg-transparent pb-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        WhatsApp / Telegram *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.messenger}
                        onChange={(e) => setForm((f) => ({ ...f, messenger: e.target.value }))}
                        placeholder="@username or WhatsApp"
                        className="mt-2 w-full border-b border-white/20 bg-transparent pb-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Describe Your Idea
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={form.idea}
                      onChange={(e) => setForm((f) => ({ ...f, idea: e.target.value }))}
                      placeholder="How can we help you?"
                      className="mt-2 w-full border-b border-white/20 bg-transparent pb-2 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        What is your budget? *
                      </label>
                      <select
                        value={form.budget}
                        onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                        className="mt-2 w-full border-b border-white/20 bg-[#25262B] pb-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                      >
                        {WEB3_BUDGET_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-[#232428] text-white">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        How did you hear about us?
                      </label>
                      <select
                        value={form.referral}
                        onChange={(e) => setForm((f) => ({ ...f, referral: e.target.value }))}
                        className="mt-2 w-full border-b border-white/20 bg-[#25262B] pb-2.5 text-sm text-white focus:border-[#FFDE1A] focus:outline-none"
                      >
                        {WEB3_REFERRAL_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-[#232428] text-white">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[#FFDE1A]/75 bg-[#2A2B31] px-8 py-3 text-sm font-extrabold uppercase tracking-wider text-white shadow-[0_0_24px_-4px_rgba(255,222,26,0.45)] hover:bg-[#FFDE1A] hover:text-black disabled:opacity-50 transition cursor-pointer"
                  >
                    <span>{submitting ? 'Submitting…' : 'Submit'}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>

            {/* Right Bright Gold Card + Direct Contact Channels */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative overflow-hidden rounded-2xl bg-[#FFDE1A] p-7 sm:p-8 text-black">
                <div className="space-y-6 pr-6">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em]">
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
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em]">
                      Response SLA
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-black/90">
                      {config.contact.responseTime || 'Typically responds within 24 business hours'}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerEnquiry('Direct WhatsApp / Telegram Web3 Request')}
                className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-[#24252A]/92 p-5 text-left hover:border-[#FFDE1A]/60 transition cursor-pointer"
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
                className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-[#24252A]/92 p-5 text-left hover:border-[#FFDE1A]/60 transition"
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
  );
}
